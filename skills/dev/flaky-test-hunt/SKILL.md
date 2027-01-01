---
name: flaky-test-hunt
description: Trouve pourquoi un test échoue par intermittence, et prouve qu'il est réparé en calculant le nombre de passages nécessaires au lieu de relancer trois fois. Classe la cause (temps, ordre, état partagé, réseau, concurrence, aléa) par des expériences qui la font varier. Utiliser quand un test « passe en relançant », échoue seulement en intégration continue, ou avant d'ajouter un retry. Ne pas utiliser pour un test qui échoue à chaque fois, ni pour une suite seulement lente.
metadata:
  domain: dev
  version: "1.1"
---

# Chasse au test instable

Un test instable dit vrai une fois sur vingt. Le relancer ne répare rien : cela apprend à l'équipe à ignorer le rouge. Et parfois le défaut est dans le **produit**, pas dans le test.

## Quand l'activer

- « Relance, ça passe. »
- Vert en local, rouge en intégration continue.
- Quelqu'un propose un `retry`, un `sleep` ou un `skip`.

## Quand ne pas l'activer

- Échec systématique : c'est un bug ordinaire.
- Suite lente mais fiable : problème de performance.

## Procédure

### 1. Mesurer le taux avant de toucher au code

Regarder d'abord ce que la suite écrit et qui elle appelle : elle va tourner des centaines de fois. Jamais sur la production, une base partagée ou un service payant.

Lancer le test seul, puis dans la suite, **50 fois** chacun. Moins de 3 échecs : doubler et recompter depuis zéro, 400 passages au plus. Choisir ce nombre avant de lancer : s'arrêter juste après un échec gonfle le taux. Noter échecs et passages, puis :

```bash
node scripts/runs-needed.mjs --failures 3 --runs 50
```

Le script donne l'intervalle du vrai taux et le **nombre de passages verts qu'il faudra** après correction pour conclure : 119 pour 3 échecs sur 50, mais 6 pour 25 sur 50. Avec 5 % d'échecs, dix passages verts arrivent par hasard six fois sur dix.

Impossible à reproduire : partir des journaux d'intégration continue et **augmenter la pression** (étape 2) au lieu de deviner.

### 2. Faire varier une chose à la fois

| Expérience | Si le taux change, la cause est |
|---|---|
| Test seul, puis suite complète | État partagé, ordre |
| Ordre aléatoire, graine notée | Dépendance entre tests |
| Processeur ralenti ×4, ou un seul cœur | Attente trop courte, concurrence |
| Exécution en parallèle ×8 | Port, fichier, ligne de base de données partagés |
| Horloge à 23 h 59, fuseau différent, 29 février | Temps |
| Réseau coupé | Appel extérieur caché |
| Graine aléatoire fixée | Données de test |

Changer deux choses à la fois ne prouve rien. **Noter le taux de chaque essai**, y compris ceux qui ne changent rien.

### 3. Décider où est le défaut

Question : *un utilisateur pourrait-il rencontrer cet enchaînement ?*

- **Oui** → bug du produit : double clic avant réponse, deux réponses dans le désordre. Écrire un test qui **force** cet ordre, puis corriger le produit.
- **Non** → bug du test : corriger l'isolation ou l'attente.

### 4. Corriger la cause

| Cause | Correction | Faux remède |
|---|---|---|
| Attente | Attendre l'**état** voulu | `sleep` plus long |
| Horloge | Injecter l'heure | Tolérance élargie |
| État partagé | Chaque test crée et nomme ses données | Nettoyage à la fin, qui ne s'exécute pas en cas d'échec |
| Ordre d'une liste | Trier dans la requête, ou comparer sans ordre | Comparer le premier élément |
| Concurrence | Barrière explicite dans le test | Désactiver le parallélisme partout |

### 5. Prouver

Mener la preuve dans la condition qui échoue le plus : elle y est la plus courte. Avant de corriger, mesurer cette condition une fois de plus depuis zéro, car le plus haut de plusieurs comptes tient en partie au hasard. Après, faire le nombre de passages donné par le script. **Zéro échec requis.** Un seul remet à l'étape 2. Trop long : chercher une condition qui échoue plus souvent, ou écrire « pas encore prouvé ».

### 6. En attendant

Un test instable non réparé sort de la barrière, avec un nom, une date limite et un ticket. Ni `retry` silencieux, ni `skip` sans échéance. S'il couvre un paiement ou un droit d'accès, il reste bloquant et devient la priorité.

### 7. Rendre

Taux avant, expérience qui a isolé la cause, défaut du test ou du produit, correction, passages verts faits sur passages nécessaires.

## Exemples

### Réussi : le défaut était dans le produit

> 4 échecs sur 100 en suite, 0 sur 400 seul, 25 sur 50 avec le processeur ralenti ×4. Cause : deux recherches lancées, la plus lente revient en dernier et écrase la bonne. **Un utilisateur le voit en tapant vite.** Produit corrigé : la réponse périmée est annulée. Test ajouté qui rend les réponses dans l'ordre inverse.
> Preuve sous pression : 0 échec sur 50, pour 6 nécessaires.

L'expérience désigne la cause, et le test protège désormais contre le vrai bug.

### Réussi : preuve encore insuffisante

> Correction faite, 40 passages verts. Avant, 4 échecs sur 200 : il en faut 301 pour écarter le hasard. **Non conclu.** Lancé en parallèle cette nuit ; le ticket reste ouvert.

Dire « pas encore prouvé » fait partie du travail.

### Contre-exemple : la rustine

> « J'ai augmenté le délai à 5 secondes et ajouté `retry: 3`. J'ai relancé trois fois, tout est vert. »

Trois passages verts ne prouvent rien à 5 % d'échec : 86 % de chances de les obtenir sans aucune correction. Le `retry` cachera le prochain vrai bug.

## Limites et modes d'échec

- Le calcul suppose des passages indépendants. S'ils partagent une base ou un cache, ils ne le sont pas : l'intervalle est trop optimiste.
- Avant et après se comptent dans les mêmes conditions : même machine, même charge. Si la charge a baissé entre-temps, le test échoue moins sans être réparé.
- Le taux local n'est pas celui de l'intégration continue. Prouver là où le test échoue.
- Certains ordonnancements n'apparaissent jamais sous pression. Pour un code concurrent critique, passer à un outil qui explore les ordres possibles.
- Ne pas passer deux jours sur un test qui ne protège rien : le supprimer est une réponse, à dire clairement.
