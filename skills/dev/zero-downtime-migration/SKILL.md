---
name: zero-downtime-migration
description: Découpe un changement de schéma PostgreSQL en étapes déployables sans coupure (ajouter, écrire en double, remplir, basculer, cesser d'écrire, retirer) et repère les verrous dangereux dans le SQL. Utiliser avant d'exécuter une migration sur une base en service, pour renommer, typer, contraindre, indexer ou supprimer une colonne, ou quand une migration a bloqué la production. Ne pas utiliser pour une base vide, un prototype local ou un changement de moteur de base.
metadata:
  domain: dev
  version: "1.0"
---

# Migration sans coupure

Deux choses cassent la production : un **verrou** qui fait attendre toutes les requêtes, et une **version du code** qui ne connaît pas le schéma du moment. Pendant un déploiement, l'ancien code et le nouveau tournent ensemble. Chaque étape doit donc convenir aux deux.

## Quand l'activer

- Migration à relire ou à écrire pour une table lue ou écrite en continu.
- Renommer, changer un type, rendre obligatoire, ajouter une clé étrangère, un index, supprimer.
- « La migration a gelé le site. »

## Quand ne pas l'activer

- Base vide, table créée dans la même migration, projet sans utilisateurs : une seule étape suffit, le dire.
- Coupure annoncée et acceptée : plus simple et souvent plus sûr. La proposer si elle coûte moins que cinq déploiements.

## Procédure

### 1. Relever le terrain

Version de PostgreSQL, taille de la table, écritures par seconde, réplicas, durée maximale de verrou acceptable, moyen de revenir en arrière. Sans la taille ni la version, écrire le plan pour le cas prudent et **marquer l'hypothèse**.

### 2. Analyser le SQL

```bash
node scripts/lint-migration.mjs migrations/0042.sql
```

Le script reconnaît les formes dangereuses courantes. Il ne connaît ni la taille des tables ni la version : trier ses constats, ne pas les recopier.

### 3. Traduire chaque opération

| Voulu | Risque | Forme sûre |
|---|---|---|
| Renommer une colonne | L'ancien code échoue aussitôt | Nouvelle colonne, double écriture, bascule, retrait |
| Changer un type | Réécriture sous verrou exclusif | Comme un renommage. Exceptions : `varchar(n)` agrandi, `varchar` vers `text` |
| Rendre obligatoire | Parcours complet sous verrou | `CHECK (c IS NOT NULL) NOT VALID`, `VALIDATE`, `SET NOT NULL`, retirer le `CHECK`. Depuis PostgreSQL 12, le `CHECK` validé évite le second parcours |
| Clé étrangère | Parcours, et verrou sur **les deux** tables | `NOT VALID`, puis `VALIDATE CONSTRAINT` à part |
| Index | Écritures bloquées | `CREATE INDEX CONCURRENTLY`, hors transaction |
| Valeur par défaut volatile (`gen_random_uuid()`) | Réécriture complète | Colonne vide, défaut ensuite, remplissage par lots |
| Supprimer une colonne | L'ancien code la lit ou l'écrit encore | Cesser de la lire **et de l'écrire** un déploiement avant |

Une valeur par défaut **constante** ne réécrit plus la table depuis PostgreSQL 11 : ne pas alourdir le plan pour elle.

### 4. Découper en étapes

Une étape commence quand la précédente est partout. Pour chacune : le SQL, l'état du code avant et après, la condition pour passer à la suivante, le retour arrière.

1. **Ajouter** : colonne facultative. L'ancien code l'ignore.
2. **Écrire en double** : le code écrit les deux et lit l'ancienne.
3. **Remplir** par lots de 1 000 à 10 000, dans l'ordre de la clé, une transaction par lot, avec pause. Ne toucher que les lignes vides, pour pouvoir reprendre et ne pas écraser une écriture récente.
4. **Vérifier** : une requête compte les écarts. Passer seulement à zéro, deux fois à un jour d'intervalle.
5. **Basculer la lecture**, réversible par un réglage. Garder la double écriture.
6. **Cesser d'écrire l'ancienne**, après un cycle d'activité complet (paie, clôture mensuelle). Si elle est `NOT NULL`, lever d'abord cette contrainte : sinon chaque ajout de ligne échoue. À partir d'ici, revenir à l'ancien code demande de la remplir à nouveau.
7. **Retirer** la colonne, quand plus aucune version en service ne la nomme. C'est le point de non-retour.

L'ordre 2 puis 3 n'est pas négociable : remplir avant d'écrire en double laisse un trou. Sauter la 6 non plus : le code en place écrirait dans une colonne disparue.

### 5. Borner les verrous

```sql
SET lock_timeout = '2s';
```

En tête de toute modification de structure. Même une opération instantanée attend derrière une longue lecture, et **tout le monde attend derrière elle**. Mieux vaut échouer et réessayer que former une file.

### 6. Rendre

Un tableau des étapes, le SQL de chacune, la requête d'écart, le point de non-retour en toutes lettres, et ce qui n'a pas pu être vérifié. Essayer sur une copie de taille réelle avant.

## Exemples

### Réussi : renommer `client` en `account_id`

> 7 étapes. Point de non-retour : la 7, retrait de `client`. Dès la 6, revenir en arrière demande de remplir `client` à nouveau.
> Condition pour passer de 4 à 5 : `SELECT count(*) FROM orders WHERE account_id IS DISTINCT FROM client` rend 0 le lundi et le mardi.
> Hypothèse : PostgreSQL 15, 40 millions de lignes, estimées et non vérifiées.

La condition est une requête, pas une impression. Le point de non-retour est nommé.

### Réussi : simplifier

> Demande : plan en cinq étapes pour ajouter `is_archived boolean NOT NULL DEFAULT false`. PostgreSQL 14, valeur constante : la table n'est pas réécrite. **Une étape**, avec `lock_timeout`.

La méthode sert aussi à enlever des étapes.

### Contre-exemple : la migration qui passe en test

> ```sql
> BEGIN;
> ALTER TABLE orders RENAME COLUMN client TO account_id;
> ALTER TABLE orders ALTER COLUMN account_id SET NOT NULL;
> CREATE INDEX ON orders (account_id);
> COMMIT;
> ```
> « À exécuter de préférence la nuit. »

Les trois verrous sont gardés jusqu'au `COMMIT`. L'ancien code échoue dès la première ligne. La nuit réduit le nombre de victimes, pas la durée du blocage.

## Limites et modes d'échec

- Écrit pour PostgreSQL. MySQL et SQL Server ont d'autres verrous ; les étapes restent valables, pas le tableau.
- `CREATE INDEX CONCURRENTLY` interrompu laisse un index invalide : le chercher dans `pg_index` (`indisvalid = false`) et le supprimer avant de réessayer.
- La double écriture dans le code rate ce qui passe à côté : scripts, tâches de nuit, autre service. Les recenser, ou employer un déclencheur.
- Un remplissage trop rapide sature les réplicas. Surveiller leur retard et ralentir.
