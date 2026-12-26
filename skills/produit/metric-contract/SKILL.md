---
name: metric-contract
description: Fixe la définition d'un indicateur (question, formule, population, moment, source, responsable) pour que deux équipes obtiennent le même nombre, et enquête quand elles ne l'obtiennent pas. Utiliser quand deux tableaux de bord se contredisent, qu'on crée un KPI, qu'un chiffre va dans un rapport, ou qu'un objectif est lié à une mesure. Ne pas utiliser pour choisir la stratégie de l'entreprise, dessiner un graphique, ou lire un test (voir experiment-readout).
metadata:
  domain: produit
  version: "1.0"
---

# Contrat d'indicateur

« 1 240 clients actifs » dit le marketing, « 987 » dit la finance. Les deux requêtes sont correctes. Il n'y a pas d'erreur de calcul, il y a **deux questions qui portent le même nom**. Le contrat donne un nom à chaque question.

## Quand l'activer

- Deux chiffres différents pour « la même chose ».
- Nouvel indicateur, objectif chiffré, rapport à des investisseurs.
- Un indicateur s'améliore et personne n'y croit.

## Quand ne pas l'activer

- Décider ce que l'entreprise doit viser : stratégie d'abord.
- Exploration ponctuelle : une note sous le chiffre suffit.

## Procédure

### 1. Écrire la décision qu'il sert

« Si ce nombre passe sous ___, alors ___ fera ___. » Phrase impossible à finir : l'indicateur est un décor. Le retirer, ou le laisser hors du tableau principal.

### 2. Remplir le contrat

| Champ | À préciser |
|---|---|
| Nom | Unique et parlant : « Clients facturés du mois », pas « Actifs » |
| Question | Une phrase, sans jargon |
| Formule | Numérateur et dénominateur séparés |
| Grain | Personne, compte, commande : **ce que l'on compte** |
| Population | Inclus et exclus : essais, comptes de test, salariés, remboursés, filiales |
| Moment | Date de quel événement, quel fuseau, clôture du mois |
| Source | Table et champ qui font foi, un seul |
| Stabilité | Le passé peut-il changer ? Jusqu'à quand ? |
| Responsable | Une personne, qui tranche |
| Garde-fou | L'indicateur qui montrerait qu'on triche |

### 3. Fabriquer cinq cas pénibles

Écrire cinq enregistrements et dire à la main s'ils comptent : *un client en pause ; un remboursé le lendemain ; deux comptes pour une entreprise ; un achat à 23 h 50 le 31 ; un salarié qui teste*. **C'est la définition réelle.** Les transformer en tests de la requête.

### 4. Réconcilier deux chiffres

1. Même jour, même fuseau, même heure d'extraction.
2. Sortir les **identifiants** des deux côtés, pas les totaux.
3. Trois listes : dans les deux, seulement à gauche, seulement à droite.
4. Prendre dix identifiants de chaque côté et expliquer chacun.
5. Classer les écarts par cause jusqu'à **tomber juste à l'unité**. « Environ » cache une deuxième cause.

Puis choisir : une seule définition, ou deux noms.

### 5. Prévoir la triche honnête

Un indicateur devenu objectif change les comportements. Demander : *comment l'améliorer sans rien améliorer ?* Temps de réponse → réponses vides. Tickets fermés → fermetures trop tôt. Lui associer un garde-fou lu en même temps.

### 6. Changer sans mentir

Nouvelle définition : nouvelle version, date, **recalcul du passé** ou rupture visible sur la courbe. Ne jamais remplacer en silence, surtout si le nouveau chiffre est meilleur.

### 7. Rendre

Le contrat, les cinq cas, l'écart expliqué à l'unité s'il y en avait un, ce qui change pour qui, et l'emplacement de la définition : à côté du chiffre, pas dans un dossier.

## Exemples

### Réussi : 253 clients d'écart, expliqués

> Marketing 1 240, finance 987. Même extraction, 1er décembre, heure de Paris.
> Seulement marketing : **241** essais gratuits, **19** comptes de test. Seulement finance : **7** clients facturés sans connexion.
> 987 + 241 + 19 − 7 = 1 240. Juste à l'unité.
> Décision : deux noms. « Comptes actifs » (usage, marketing) et « Clients facturés » (finance). Le rapport aux investisseurs emploie le second.

L'écart est entièrement expliqué, et le mot ambigu disparaît.

### Réussi : un objectif avec son garde-fou

> « Première réponse en moins d'une heure » → accompagné de « rouvert sous 7 jours ». Le premier passe de 52 à 84 %, le second de 6 à 19 %. **On répond plus vite et moins bien.** Objectif suspendu.

Sans le second chiffre, l'équipe aurait été félicitée.

### Contre-exemple : la définition qui n'en est pas une

> « Utilisateur actif : utilisateur engagé qui interagit régulièrement avec la plateforme. Objectif : +20 %. »

« Engagé », « régulièrement » et « interagit » se choisissent après coup. Pour gagner 20 %, il suffira de compter l'ouverture d'un courriel.

## Limites et modes d'échec

- Un contrat ne rend pas la donnée juste : si la source est incomplète, le dire dans le champ source.
- Trop de contrats se contournent. Commencer par les cinq nombres que la direction regarde vraiment.
- Certaines définitions sont imposées (comptabilité, droit, contrat bancaire) : elles priment.
- Un petit groupe peut rendre une personne reconnaissable. Sous dix personnes, ne pas publier le détail.
