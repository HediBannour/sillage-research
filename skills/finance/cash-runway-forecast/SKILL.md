---
name: cash-runway-forecast
description: Construit une prévision de trésorerie sur 13 semaines à partir des dates réelles d'encaissement et de paiement, trouve le jour du creux dans trois scénarios, et classe les décisions selon leur délai d'effet. Utiliser quand on demande combien de temps on tient, si on peut embaucher ou acheter, un plan de trésorerie, ou quand un gros client paie en retard. Ne pas utiliser pour un budget annuel, un compte de résultat, une valorisation, ni comme conseil fiscal ou juridique.
metadata:
  domain: finance
  version: "1.0"
---

# Trésorerie sur 13 semaines

Une entreprise rentable peut manquer d'argent un vendredi. La division « solde ÷ dépenses mensuelles » cache ce vendredi. On suit donc **des dates et des montants qui bougent**, pas des mois ni des factures émises.

## Quand l'activer

- « On tient jusqu'à quand ? », « on peut recruter en mars ? »
- Un client important paie en retard, un emprunt se négocie.
- Chaque semaine quand il reste moins de six mois.

## Quand ne pas l'activer

- Budget annuel, rentabilité, valeur de l'entreprise : autres modèles.
- Paiements déjà impossibles : appeler aujourd'hui l'expert-comptable. En France, la cessation des paiements se déclare **sous 45 jours** ; ne pas remplacer ce conseil.

## Procédure

### 1. Partir du solde bancaire

Le solde du jour, sur le relevé, tous comptes réunis. Pas le solde comptable. Retirer ce qui n'est pas à l'entreprise et n'aura pas de ligne plus bas : avances à rendre, dépôts de garantie, sommes bloquées. La TVA à reverser, elle, est une **sortie datée** (étape 3) : la retirer ici aussi la compterait deux fois.

### 2. Lister les encaissements à leur date probable

Pour chaque facture : montant **TTC**, échéance, et la date où *ce client-là* paie d'habitude. Un client qui paie à 52 jours paiera à 52 jours.

Marquer `sure` seulement si la facture est envoyée et non contestée. Un contrat « presque signé » n'est pas sûr. Un prélèvement automatique est `fixed` : il ne glisse pas.

### 3. Lister les sorties, oublis compris

Salaires nets **et** cotisations, qui partent à deux dates ; TVA ; impôt et acomptes ; loyer ; remboursements d'emprunt ; assurances annuelles ; primes, congés payés, matériel. Parcourir **douze mois de relevés** : les oublis sont annuels ou trimestriels.

### 4. Fixer un plancher

Le montant sous lequel on agit, pas zéro. Départ usuel : un mois de salaires et de cotisations. L'écrire avant de voir le résultat.

### 5. Calculer

```bash
node scripts/runway.mjs previsions.json
```

Modèle à copier : `assets/previsions-exemple.json`. Le script donne le solde de chaque semaine et **le jour du point bas** dans trois cas : prévu, encaissements en retard de 21 jours, seulement le sûr.

### 6. Lire

- Le **point bas**, pas le solde final : la treizième semaine peut être belle.
- L'écart entre « prévu » et « +21 jours » mesure la dépendance aux bons payeurs.
- Le premier client en part des encaissements : au-delà d'un tiers, refaire le calcul **sans lui**.

### 7. Classer les décisions par délai d'effet

| Effet en | Décisions |
|---|---|
| Jours | Relancer par téléphone, facturer ce qui est livré, reporter un achat |
| Semaines | Acompte à la commande, échelonner avec un fournisseur, délai demandé à l'administration **avant** l'échéance |
| Mois | Prix, embauche décalée, ligne de crédit, financement |

Règle : une ligne de crédit se demande quand on n'en a pas besoin. Si le creux est dans cinq semaines, seules les deux premières lignes comptent.

Pour une embauche, l'ajouter au fichier (salaire, cotisations, matériel) et comparer les points bas. La réponse est une date, pas oui ou non.

### 8. Rendre

En premier : *« Point bas : X € le [date]. Plancher franchi : oui ou non, dans quel scénario. »* Puis le tableau, les trois hypothèses les plus fragiles, les décisions avec leur date limite, ce qui manque. Refaire chaque semaine, et noter **l'écart entre prévu et constaté** : c'est lui qui rend le modèle fiable.

## Exemples

### Réussi : le creux était un vendredi de février

> Plancher : 22 100 €, un mois de salaires et de cotisations.
> **Prévu : 23 500 € au plus bas, le 5 mars. Avec 21 jours de retard : 8 800 € le vendredi 5 février, sous le plancher dès le 28 janvier. Avec le sûr seulement : 10 800 € le 28 mars.**
> La facture de 18 000 € du client A fait le creux de février. Le projet de mars fait celui de mars.
> À faire avant le 15 janvier : appeler A pour confirmer la date ; proposer un paiement en deux fois à l'éditeur de logiciels ; demander à l'expert-comptable si la TVA de janvier peut être étalée.
> À faire avant le 1er mars : si le projet de 15 000 € n'est toujours pas signé, décaler une dépense de mars. Il ne compte pas dans le scénario sûr.

Les trois scénarios, un responsable pour chaque creux, des actions qui agissent à temps. Prévu seul, on aurait dit « ça passe ».

### Réussi : une embauche devient une date

> Autre entreprise, plancher de 16 000 €. Embauche le 1er février : point bas à 2 100 €. Le 1er avril : 17 400 €. **Avril, si la facture B est encaissée au 12 février.** Vérification ce jour-là.

La condition est observable.

### Contre-exemple : la division

> « Vous avez 38 000 € et dépensez 24 700 € par mois, soit 1,5 mois d'autonomie. Avec vos 45 000 € de factures à venir, vous êtes tranquilles jusqu'à l'été. Pensez à réduire vos coûts. »

Aucune date. Les factures sont comptées comme de l'argent, y compris un projet non signé. La TVA du 24 janvier est oubliée.

## Limites et modes d'échec

- Treize semaines sont précises, douze mois ne le sont pas. Au-delà, passer à des fourchettes.
- Le script applique le même retard à tous. Pour un client précis, changer sa date.
- Un modèle qui n'est jamais comparé au réel rassure à tort dès le deuxième mois.
- Fiscalité, délais de paiement et procédures dépendent du pays. Ce skill prépare la discussion avec l'expert-comptable, il ne la remplace pas.
- Les relevés sont confidentiels : travailler sur des libellés neutres si l'outil n'est pas interne.
