---
name: incident-first-hour
description: Conduit la première heure d'un incident de production. Fait arrêter les dégâts avant de chercher la cause, tient un journal horodaté, sépare faits et hypothèses, rédige des messages d'état honnêtes. Utiliser quand un service est en panne ou dégradé, qu'une alerte critique arrive, que des clients signalent un blocage, ou quand on demande « la prod est tombée, on fait quoi ». Ne pas utiliser pour un bug sans impact immédiat, ni pour rédiger le bilan après l'incident (voir incident-review).
metadata:
  domain: dev
  version: "1.0"
---

# Première heure d'un incident

Pendant un incident, comprendre est un luxe. L'ordre est : **voir l'étendue, arrêter les dégâts, prévenir, comprendre**. La plupart des incidents s'allongent parce qu'une équipe cherche la cause alors qu'un retour en arrière était possible depuis dix minutes.

## Quand l'activer

- Service indisponible, erreurs en hausse, données fausses en cours d'écriture, fuite possible.
- Plusieurs personnes agissent en même temps sans coordination.

## Quand ne pas l'activer

- Défaut sans victime actuelle : ticket normal.
- L'incident est clos : `incident-review`, qui a d'autres règles.
- **Fuite de données personnelles** : appliquer cette méthode **et** prévenir aussitôt la personne chargée des données. En Europe, la notification à l'autorité se compte en 72 heures depuis la connaissance des faits.

## Procédure

### 1. Trois minutes : l'étendue

Répondre à quatre questions, avec un chiffre ou « inconnu » :

1. Qui est touché, et combien ?
2. Que ne peuvent-ils plus faire ?
3. Depuis quand ? (première erreur visible, pas première plainte)
4. **Des données sont-elles perdues, faussées ou exposées en ce moment ?**

Un oui à la 4 passe avant tout, même si cela aggrave la panne visible :

- données **faussées ou perdues** : couper l'écriture ;
- données **exposées** : couper l'accès (page, interface, clés, sessions) et garder les journaux, qui diront qui a vu quoi.

### 2. Nommer une personne qui coordonne

Elle ne corrige rien. Elle décide, tient l'heure, donne la parole. Seul : le dire tout haut et relire le journal toutes les dix minutes.

### 3. Ouvrir le journal

Une ligne par fait ou geste, avec l'heure. Marquer `FAIT`, `HYPOTHÈSE` ou `ACTION`. Une hypothèse écrite comme un fait envoie tout le monde au mauvais endroit.

### 4. Chercher ce qui a changé

Dans l'heure qui précède le début : déploiement, configuration, bascule de réglage, certificat, tâche planifiée, volume, fournisseur. Comparer avec l'heure de la **première erreur**.

### 5. Dépanner les gens, puis atténuer

**D'abord les personnes bloquées.** Que peuvent-elles faire **sans l'outil**, maintenant ? Ouvrir à la main, noter sur papier, appeler, livrer la liste d'hier. Nommer qui s'en occupe, et l'heure à laquelle on bascule si rien n'est réparé. Ce contournement tient pendant que la technique cherche.

Puis atténuer, **du plus réversible au moins réversible** :

| Geste | Quand | Attention |
|---|---|---|
| Couper un réglage | La fonction est isolable | Vérifier ce qui en dépend |
| Revenir en arrière | Un déploiement coïncide | **Une migration est-elle passée ?** L'ancien code doit connaître le schéma |
| Déplacer ou limiter le trafic | Surcharge | Protéger d'abord paiement et connexion |
| Ajouter de la capacité | Saturation prouvée | Aggrave une base de données déjà pleine |
| Redémarrer | État bloqué | Capturer journaux et mémoire **avant** : la preuve disparaît |
| Corriger en avant | Rien d'autre n'est possible | Deux paires d'yeux |

Un geste à la fois. Écrire l'effet attendu **avant**, regarder l'indicateur, attendre. Sans effet en dix minutes : annuler et passer au suivant.

Critère : si revenir en arrière est sûr et que la coïncidence est plausible, **le faire sans attendre la preuve**.

### 6. Prévenir

Premier message dans les 15 minutes, puis à l'heure annoncée, même sans nouveauté.

> **[Heure]** — [Ce que les gens ne peuvent plus faire], depuis [heure]. [Ce qui marche encore.] [Le geste en cours.] Prochain message à [heure].

Ne pas écrire : la cause supposée, une heure de retour non fondée, « quelques utilisateurs » si le nombre est inconnu, « aucune donnée touchée » sans vérification.

### 7. Constater la fin

L'incident est fini quand l'**indicateur du client** est revenu à la normale pendant 30 minutes, pas quand le correctif est en ligne. Ensuite : file d'attente à rattraper, données à réparer, clients à rappeler, journal conservé.

### 8. Rendre

À tout moment, tenir ce tableau : étendue, **ce que font les gens bloqués en attendant**, faits, hypothèses avec le test qui les trancherait, action en cours et effet attendu, prochain message.

## Exemples

### Réussi : revenir d'abord

> 14:02 FAIT 31 % des paiements échouent, première erreur 13:47.
> 14:03 FAIT déploiement 13:44, sans migration.
> 14:04 ACTION retour à la version précédente. Attendu : erreurs sous 1 % avant 14:10.
> 14:09 FAIT 0,4 %. La cause reste inconnue ; recherche sur l'environnement de test.

Sept minutes, sans connaître la cause. L'effet attendu est écrit avant le geste.

### Réussi : retour en arrière refusé

> 09:20 FAIT commandes en erreur depuis 09:05. Déploiement 09:03 **avec** migration : colonne `zone` supprimée.
> 09:21 L'ancienne version lit `zone` : revenir casserait aussi la lecture. ACTION réglage `nouveau_calcul` coupé. Attendu : commandes rétablies au tarif standard.

La vérification du schéma évite une seconde panne.

### Contre-exemple : l'enquête en direct

> « La cause est probablement une fuite mémoire. Analysons les journaux, vérifions la base, le réseau et le cache, puis redémarrons tous les services et ajoutons des serveurs. Message : "Nous rencontrons un léger ralentissement, tout sera rétabli sous peu." »

Aucune étendue, une hypothèse présentée comme cause, cinq gestes à la fois dont on ne saura pas lequel a servi, et une promesse sans fondement.

## Limites et modes d'échec

- Un agent sans accès aux systèmes ne constate rien : il pose les questions et tient le journal. Il ne doit pas inventer un indicateur.
- Tout geste sur la production reste décidé par la personne qui coordonne. Proposer la commande, ne pas l'exécuter sans accord.
- Les pannes de fournisseur ne s'atténuent pas toujours. Prévenir et réduire la dépendance devient alors le seul travail.
- La fatigue fait les secondes pannes : relayer la coordination après deux heures.
