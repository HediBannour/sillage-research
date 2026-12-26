---
name: cohort-retention-read
description: Construit et lit une table de rétention par cohorte sans se faire piéger par les périodes incomplètes, les petits effectifs et le mélange des segments, puis dit où agir. Utiliser quand on parle de rétention, churn, cohortes, clients qui partent, ou quand une courbe « s'effondre » le dernier mois. Ne pas utiliser pour un taux de résiliation comptable isolé, un test A/B (voir experiment-readout) ou une prévision de trésorerie.
metadata:
  domain: produit
  version: "1.0"
---

# Lire une rétention par cohorte

Une moyenne de rétention mélange des clients d'hier et d'il y a deux ans. La cohorte les sépare. Mais elle ment aussi, de trois façons : le dernier mois n'est pas fini, trois personnes font un pourcentage, et deux publics opposés se compensent.

## Quand l'activer

- « On garde nos clients ? », « le churn augmente ? »
- Une table ou une courbe de cohortes à interpréter.
- Vérifier si un changement de produit a servi.

## Quand ne pas l'activer

- Décider entre deux versions testées au hasard : lire l'expérience.
- Moins de 50 clients au total : appeler les partants.

## Procédure

### 1. Définir « encore là »

Un geste qui prouve que la valeur a été reçue, à la fréquence naturelle du produit. Paie : une paie lancée dans le mois. Messagerie : un message dans la semaine. **« Connecté » n'est pas une valeur.** Écrire la définition au-dessus de la table.

Vérifier : qui est exclu (comptes de test, salariés, remboursés) ? La date est celle de l'inscription ou du premier paiement ?

### 2. Construire

```bash
node scripts/cohorts.mjs activite.csv --until 2026-12-21
```

Le CSV contient `user,date` et, si possible, `signup`. `--until` est le dernier jour réellement couvert. Le script retire les mois ouverts, signale les effectifs sous 30 et les baisses que plusieurs cohortes ont eues le même mois.

Sans accès aux données brutes, demander la taille de chaque cohorte **et** la date d'extraction avant de commenter.

### 3. Écarter les trois pièges

1. **Diagonale incomplète.** Les dernières cases de chaque ligne sont dans le mois en cours. Une chute alignée sur la diagonale est un effet de calendrier.
2. **Effectif.** Sous 30, un client vaut plus de 3 points. Regrouper en trimestres.
3. **Mélange.** Refaire la table pour deux ou trois segments (offre, canal, taille). Si les courbes s'écartent, la moyenne n'existe pas.

### 4. Lire dans trois directions, la diagonale d'abord

**1. En diagonale** (même mois du calendrier). Écrire **la perte de chaque case par rapport à la précédente, rangée par mois réel**. Le M3 des arrivés de janvier et le M1 des arrivés de mars tombent tous deux en avril :

| Perte, en points | février | mars | avril | mai |
|---|---|---|---|---|
| Arrivés en janvier | −39 (M1) | −9 | **−19** | +15 |
| Arrivés en février | | −41 (M1) | **−25** | +16 |
| Arrivés en mars | | | **−63** (M1) | +14 |

Un M1 se compare aux autres M1. **Une colonne où tout le monde perd plus que d'habitude est un événement** (panne, prix, fermeture), pas un défaut de ces cohortes, que la courbe remonte ensuite ou non. Le nommer ou le chercher **avant** d'accuser la cohorte la plus récente.

**2. En ligne** (une cohorte vieillit), une fois écartées les cases ouvertes, les petits effectifs et la date accidentée : à quel moment part-on ? Dire **à partir de quel âge et à quelle valeur** la courbe cesse de descendre : c'est le plateau. Pas de plateau : le produit ne se rend pas encore indispensable, l'acquisition remplit une passoire.

**3. En colonne** (même âge, cohortes successives) : les nouveaux restent-ils mieux que les anciens ? C'est la seule lecture qui montre un progrès du produit.

### 5. Situer la perte

| La courbe | Chercher | Agir sur |
|---|---|---|
| Chute au premier mois, puis plate | La valeur n'a jamais été atteinte | Première semaine, ciblage |
| Baisse lente, sans plateau | Usage qui s'éteint | Raison de revenir |
| Marche à 12 mois | Renouvellement | Preuve de valeur avant l'échéance |
| Remontée | Usage saisonnier, retours | Définition de « actif » |

### 6. Vérifier avant de conclure

Une amélioration en colonne coïncide souvent avec un changement de **canal** ou de saison. Comparer à composition égale. Puis dire ce qui reste une hypothèse.

### 7. Rendre

La définition, la table sans cases ouvertes, **la table des pertes par mois réel**, une phrase par direction, **la** perte prioritaire en nombre de clients (pas en points), l'hypothèse, et la vérification la moins chère : souvent cinq appels.

## Exemples

### Réussi : la chute qui n'existait pas

> « La rétention s'effondre en décembre » : extraction du 9 décembre. Les six cases concernées sont ouvertes. **Une fois retirées : plateau à 41 % depuis M3, sur 5 cohortes.**
> En colonne : M1 passe de 58 % à 66 % depuis septembre. Mais le canal partenaires apparaît en septembre ; hors partenaires, 58 % → 59 %. **Le produit n'a pas progressé, le public a changé.**

Deux conclusions évitées, chacune par une vérification simple.

### Réussi : le même mois pour tout le monde

> Salle d'escalade, abonnés par mois d'arrivée. Janvier : M1 61 %, M2 52, **M3 33**, M4 48. Février : M1 59, **M2 34**, M3 50. Mars : **M1 37**, M2 51.
> Rangées par date (table de l'étape 4), les trois fortes pertes tombent en **avril** : la salle a fermé onze jours pour travaux.
> Avril mis de côté, on perd du monde jusqu'à M2, puis plus : **plateau vers 50 %**.

Lue en ligne, chaque cohorte semblait avoir son propre problème. Aucune n'en avait.

### Réussi : priorité en clients

> Perte M0 → M1 : 210 clients par mois. Perte M11 → M12 : 14 clients, mais 38 % du revenu perdu. **Deux chantiers distincts**, l'ordre dépend de l'objectif du trimestre : volume ou revenu.

Le pourcentage cachait l'enjeu ; le choix est rendu à qui doit le faire.

### Contre-exemple : le commentaire de courbe

> « La rétention est de 72 % au mois 1 et de 35 % au mois 6, ce qui est dans la moyenne du secteur. La baisse en décembre est inquiétante. Recommandations : améliorer l'onboarding et mettre en place un programme de fidélité. »

La baisse est le mois en cours. La « moyenne du secteur » n'a pas de source. Les recommandations seraient les mêmes avec d'autres chiffres.

## Limites et modes d'échec

- La cohorte montre quand et qui, jamais pourquoi. Compléter par des entretiens (`switch-interview`).
- Les comparaisons avec d'autres entreprises valent peu : leurs définitions diffèrent.
- Un produit saisonnier ou d'usage unique n'a pas de plateau, et ce n'est pas un défaut.
- Chercher longtemps dans dix segments finit par trouver un écart. Au-delà de trois découpages, traiter le résultat comme une piste.
