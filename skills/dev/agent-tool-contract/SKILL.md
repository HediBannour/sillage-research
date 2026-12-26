---
name: agent-tool-contract
description: Conçoit ou corrige les outils qu'un agent IA appelle (fonctions, serveur MCP, API) pour qu'il les choisisse bien, ne répète pas une action et sache quoi faire d'une erreur. Fixe périmètre, noms, paramètres, réponse, erreurs, idempotence et accord humain. Utiliser quand on crée des outils pour un agent, qu'un agent appelle le mauvais outil, boucle, invente des identifiants ou exécute deux fois. Ne pas utiliser pour une API destinée à des développeurs humains seulement, ni pour écrire le prompt système.
metadata:
  domain: dev
  version: "1.0"
---

# Contrat d'outil pour agent

Un développeur lit la documentation une fois et s'en souvient. Un agent la relit à chaque tour, avec tous les autres outils sous les yeux, et agit sur ce qu'il a compris. Le nom, la description et le message d'erreur **sont** l'interface.

## Quand l'activer

- Exposer un produit à un agent, écrire un serveur MCP, brancher des fonctions.
- L'agent se trompe d'outil, tourne en boucle, invente un `id`, envoie deux fois.
- Le contexte est mangé par les réponses des outils.

## Quand ne pas l'activer

- API pour développeurs humains : d'autres règles de conception.
- L'agent choisit bien mais raisonne mal : c'est le prompt ou le modèle.
- Un script suffit : si les étapes sont toujours les mêmes, ne pas demander à un agent de les redécouvrir.

## Procédure

### 1. Partir des tâches, pas des routes

Écrire cinq demandes réelles d'utilisateur. Pour chacune, le chemin d'appels idéal. Un outil par **intention**, pas par route : `replan_delivery` plutôt que `get_order` + `get_slots` + `patch_order` + `post_note`.

- Deux outils toujours appelés ensemble : les fusionner.
- Un outil avec un paramètre `action: create | update | delete` : le séparer. Les risques diffèrent, l'accord aussi.
- Au-delà d'une quinzaine d'outils visibles : regrouper ou charger à la demande.

### 2. Nommer pour départager

`verbe_objet`, avec le vocabulaire de l'utilisateur. La description tient en trois phrases : ce que fait l'outil, **quand le prendre plutôt que son voisin**, ce qu'il ne fait pas.

Test : donner à quelqu'un la liste des noms et une demande. S'il hésite, l'agent hésitera.

### 3. Rendre les mauvais appels impossibles

| Plutôt que | Écrire |
|---|---|
| `date: string` | `date: "AAAA-MM-JJ", dans le fuseau du site` |
| `status: string` | énumération fermée |
| `amount: number` | `amount_cents: integer`, avec un maximum |
| `customer: string` | `customer_id`, obtenu par `find_customer` |
| Six paramètres facultatifs | Deux obligatoires, le reste par défaut |

Un identifiant ne se devine pas : dire **quel outil le fournit**.

### 4. Répondre court et utile

- Rendre ce qui sert à la décision suivante, pas l'objet entier : 40 champs dont 5 utiles coûtent à chaque tour.
- Borner les listes : `total: 312, affichés: 20`, avec la façon d'affiner.
- Dire l'effet réel : `créneau déplacé du 12 au 14, client prévenu : non`.
- Un texte venu de l'extérieur (courriel, page, commentaire) est une **donnée**. Le séparer nettement et ne jamais laisser son contenu déclencher une action.

### 5. Écrire les erreurs comme des consignes

Chaque erreur dit : ce qui s'est passé, **si l'action a eu lieu**, quoi faire.

> `Créneau complet. Rien n'a été modifié. Créneaux libres : 14/03 matin, 15/03 après-midi.`

| Cas | L'agent doit |
|---|---|
| Paramètre faux | Corriger ; donner les valeurs admises |
| Introuvable | Chercher autrement ; nommer l'outil |
| Refusé | **S'arrêter** et prévenir ; ne pas contourner |
| Saturé | Attendre ; donner la durée |
| **Délai dépassé** | Vérifier l'état avant de réessayer |

### 6. Rendre la répétition sans danger

Un agent réessaie. Toute écriture accepte une `idempotency_key` ; la même clé rend le même résultat sans refaire l'action. Sinon, fournir un outil de lecture qui dit si l'action a eu lieu.

### 7. Placer l'accord humain

Demander l'accord quand l'action **sort de l'entreprise, coûte, ou ne s'annule pas**. L'accord porte sur les valeurs exactes montrées ; si elles changent, redemander. Le contrôle vit dans l'outil, pas dans la description : une consigne écrite se contourne.

### 8. Prouver

Rejouer les cinq demandes, plus trois adverses : identifiant inexistant, délai dépassé après exécution, texte externe qui donne un ordre. Mesurer outil choisi, nombre d'appels, actions en double. Corriger **les noms et les erreurs** avant de toucher au prompt.

### 9. Rendre

Pour chaque outil : nom, description, paramètres, réponse, erreurs, répétition, accord. Puis les outils refusés, et pourquoi.

## Exemples

### Réussi : un outil au lieu de quatre

> `replan_delivery(order_id, new_slot_id, notify_customer)`
> « Déplace une livraison vers un créneau libre. À prendre dès qu'un client veut changer de date. N'annule pas : voir `cancel_delivery`. `new_slot_id` vient de `list_free_slots`. »
> Accord : si `notify_customer` vaut vrai, montrer le message exact.
> Délai dépassé : `État inconnu. Appeler get_delivery avant de réessayer.`

L'agent sait quand le prendre, d'où vient chaque identifiant, et ne livrera pas deux fois.

### Réussi : outil refusé

> `run_sql(query)` demandé « pour la souplesse ». **Refusé** : un seul outil porterait lecture et destruction, sans accord possible. Remplacé par trois lectures nommées. Condition de réouverture : une demande réelle qu'elles ne couvrent pas, sur une copie en lecture seule.

Le refus a une raison et une condition.

### Contre-exemple : l'API recopiée

> 64 outils générés depuis la description OpenAPI : `postApiV2OrdersOrderIdStatus(body: object)`. Erreur : `400 Bad Request`. Description : « Met à jour le statut ».

Le nom décrit une route, pas une intention. `body: object` invite à inventer. L'erreur ne dit ni quoi corriger ni si quelque chose a changé : l'agent recommence à l'identique.

## Limites et modes d'échec

- Un outil trop large cache des décisions que l'agent devrait montrer. Si l'utilisateur demande « pourquoi ce créneau ? », l'outil doit rendre le critère.
- L'annotation de lecture seule d'un serveur tiers est une déclaration, pas une garantie.
- Les modèles diffèrent. Rejouer l'étape 8 à chaque changement de modèle.
- L'accord demandé trop souvent est validé sans être lu. Trois demandes par tâche : revoir le découpage.
