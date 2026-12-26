---
name: context-budget-plan
description: Décide ce qu'un agent doit avoir en tête, dans quel ordre et à quel moment, avec un budget de jetons chiffré, des documents chargés à la demande et des notes de reprise, au lieu de tout lui donner. Utiliser quand un agent oublie ses consignes, coûte cher, ralentit en fin de tâche ou cite de vieux fichiers. Ne pas utiliser pour choisir un modèle ni pour écrire la définition d'un outil.
metadata:
  domain: dev
  version: "1.0"
---

# Le budget de contexte

Un agent ne lit pas mieux parce qu'on lui donne plus. Chaque document inutile dilue les consignes et se paie à chaque tour. Le contexte est une table de travail, pas une armoire.

## Quand l'activer

- « Il suivait les règles au début, plus maintenant », facture qui double, réponses fondées sur un fichier périmé.

## Quand ne pas l'activer

- Un outil renvoie des erreurs peu claires : `agent-tool-contract`.
- La tâche tient en un échange court.

## Procédure

### 1. Peser ce qui y est

Relever les jetons par famille, pour un tour **au début** et un tour **à la fin** :

| Famille | Début | Fin | Sert à quoi ? |
|---|---|---|---|
| Consignes | | | |
| Définitions d'outils | | | |
| Documents joints | | | |
| Résultats d'outils | | | |
| Conversation | | | |

Le plus souvent, les résultats d'outils occupent la moitié et ne servent plus après deux tours.

### 2. Trier par durée de vie

- **Toujours utile** : but, règles bloquantes, format attendu. Court, en tête, stable.
- **Utile maintenant** : le fichier en cours, la dernière erreur.
- **Utile une fois** : une recherche, un journal. En garder la conclusion, pas le contenu.
- **Peut-être utile** : ne pas charger. Donner le **chemin** et une ligne de description.

### 3. Fixer un budget

Exemple : consignes 5 %, outils 10 %, documents 25 %, travail 45 %, réserve 15 %. La réserve sert à finir proprement. Agir à 70 % de remplissage, pas à 98 %.

### 4. Charger à la demande

Une table des matières de vingt lignes remplace vingt documents. L'agent ouvre ce qu'il lui faut, par section. Vérifier qu'il **ouvre bien** : un index que personne ne suit est du bruit.

### 5. Couper les résultats d'outils à la source

Paginer, filtrer, ne renvoyer que les champs utiles. Garder la fin d'un journal d'erreur, pas son début. Écrire les gros résultats dans un fichier et n'en rendre que le résumé et le chemin.

### 6. Écrire l'état hors de la conversation

Un fichier court, tenu à jour : but, décisions prises **et pourquoi**, fait, reste à faire, pièges trouvés. Si la conversation s'arrête, une autre reprend en lisant ce fichier. Test : une personne nouvelle pourrait-elle continuer ?

### 7. Garder le début stable

Les services qui mettent le début du contexte en cache facturent moins ce qui ne change pas. Consignes et outils d'abord, dans le même ordre, sans date ni compteur. Ce qui varie vient après.

### 8. Vérifier

Refaire la même tâche avant et après. Comparer réussite, jetons, durée. Un budget qui économise 60 % et échoue une fois sur cinq est une perte.

### 9. Rendre

La pesée, le budget, la liste « toujours, à la demande, jamais », le modèle de fichier d'état, la mesure avant et après.

## Exemples

### Réussi : 180 000 jetons devenus 46 000

> Pesée : 96 000 jetons de résultats de recherche jamais relus. La recherche écrit maintenant dans un fichier et rend dix lignes. Les règles de style passent de 14 000 à 1 800, avec un lien vers le détail. Réussite : 9 sur 10 avant, 9 sur 10 après.

La réussite est mesurée des deux côtés.

### Réussi : une reprise sans perte

> `STATUS.md` : « Décidé : garder l'ancien format jusqu'en mars, car deux clients l'importent encore. » La nouvelle session ne repropose pas de le supprimer.

La raison évite de refaire le débat.

### Contre-exemple : tout donner au cas où

> Les quarante pages du guide interne, tout le dépôt et l'historique complet sont collés au premier message.

L'agent cite la page 31, périmée, et oublie la règle de la page 2.

## Limites et modes d'échec

- Résumer perd des détails. Garder à part les valeurs exactes : identifiants, chiffres, citations.
- Les comptes de jetons varient selon le modèle : mesurer avec celui qui sera employé.
- Un contexte court n'excuse pas une consigne floue.
