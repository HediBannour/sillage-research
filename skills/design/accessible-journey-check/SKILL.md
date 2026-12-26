---
name: accessible-journey-check
description: Vérifie qu'une personne peut finir un parcours précis (acheter, s'inscrire, demander de l'aide) au clavier, au lecteur d'écran, en gros caractères et sur un petit écran, puis classe les défauts par effet sur la personne et corrige à la racine. Utiliser avant une mise en ligne, après une plainte, quand un outil automatique ne trouve « aucune erreur », ou quand un client demande si le produit est accessible. Ne pas utiliser pour choisir des couleurs (voir constrained-palette), ni pour délivrer une déclaration de conformité.
metadata:
  domain: design
  version: "1.0"
---

# Finir le parcours sans souris et sans écran

Un outil automatique trouve des fautes de code. Il ne sait pas si l'on peut acheter le billet. On choisit donc **un** parcours qui compte, et on le refait comme quelqu'un d'autre le ferait.

## Quand l'activer

- « Est-ce que notre site est accessible ? »
- Avant une mise en ligne, après une plainte, avant de répondre à un client public.
- « L'outil dit zéro erreur » : c'est là que le travail commence.

## Quand ne pas l'activer

- Choisir ou corriger des couleurs : `constrained-palette`.
- Un formulaire que tout le monde abandonne, handicap ou non : `form-completion-audit`.
- Une attestation de conformité (RGAA, norme EN 301 549) : un audit complet, par des personnes formées. Cette méthode le prépare.

## Procédure

### 1. Choisir le parcours

Celui dont dépend un droit, un revenu ou un service rendu. Un seul, de l'entrée à la confirmation. Lister ses étapes **et ses états** : menu ouvert, champ en erreur, fenêtre, message de réussite.

### 2. Passer l'outil automatique, une fois

Sur chaque état, pas seulement sur la page d'arrivée. Corriger ce qu'il trouve. Son silence ne prouve rien : il ignore l'ordre, le sens et l'impasse.

Quelqu'un s'appuie sur une bonne note, ou sur « aucune erreur » ? **L'écrire en première ligne du rapport** : l'outil lit le code, il n'essaie pas d'acheter. Voici ce qu'il n'a pas pu voir.

### 3. Refaire le parcours au clavier

| Geste | Ce qu'il faut constater |
|---|---|
| Tab, Maj+Tab | L'ordre suit la lecture. Le repère de focus se voit **toujours**, jamais sous un bandeau fixe |
| Entrée, Espace | Tout ce qui se clique répond |
| Échap | Menu et fenêtre se ferment, le focus revient au bouton qui les avait ouverts |
| Flèches | Listes, onglets et calendriers se parcourent |
| Glisser-déposer | Un autre moyen existe, sans glisser |

Noter l'étape où l'on reste bloqué. On ne contourne pas à la souris : on s'arrête.

### 4. Le refaire à l'oreille

NVDA avec Firefox ou Chrome sous Windows, VoiceOver sur Mac et iPhone, TalkBack sous Android. Écran éteint pour le dernier passage. Écouter :

- chaque commande dit son **nom**, son **rôle** et son **état** ;
- ce qui change à l'écran s'entend : prix recalculé, article ajouté, erreur, temps qui reste ;
- la liste des titres suffit à comprendre le plan de la page.

### 5. Le refaire en grand et en petit

- Texte à 200 %, puis fenêtre de 320 pixels de large : rien ne se coupe, rien ne défile de travers.
- Contraste : 4,5 pour 1 pour le texte, 3 pour 1 pour le grand texte et les contours des commandes.
- Aucune information portée par la couleur seule.
- Cibles d'au moins 24 × 24 pixels, animations réduites si la personne l'a demandé.

### 6. Vérifier ce que l'on exige de la mémoire

Une limite de temps se prolonge. On ne redemande pas ce qui a déjà été donné. Le mot de passe se colle. Pas de puzzle pour se connecter sans autre moyen.

### 7. Classer par effet, pas par numéro de critère

1. **Impasse** : la personne ne peut pas finir.
2. **Effort** : elle finit avec de l'aide ou beaucoup de temps.
3. **Gêne** : elle finit, agacée.

Corriger les impasses dans l'ordre du parcours. Une impasse à l'étape 2 rend l'étape 5 invisible.

### 8. Corriger à la racine

**Le HTML d'abord** : `<button>`, `<label>`, `<dialog>`, `<fieldset>`. Un `div` cliquable demande cinq ajouts pour imiter un bouton, et l'un d'eux sera oublié. Corriger le composant partagé plutôt que la page : vingt écrans suivent.

Quand un élément est impossible à rendre utilisable (plan, dessin, carte), offrir à côté **un autre chemin complet** vers le même résultat.

### 9. Rendre

**D'abord la réponse à la question posée** : peut-on finir, oui ou non, et peut-on publier ? Puis le parcours, un tableau *étape, ce qui se passe, pour qui, effet, correction, critère WCAG*, ce qui n'a pas été essayé, et la date d'un essai avec une personne concernée.

## Exemples

### Réussi : zéro erreur, une impasse

> Réservation d'un court de tennis. Outil automatique : aucune erreur.
> Au clavier, étape 3 sur 5 : le calendrier s'ouvre, les flèches ne font rien, Échap ferme toute la réservation. **Impasse.**
> Correction : un champ de date natif, puis les créneaux en boutons radio. Le calendrier dessiné reste, en plus.

L'outil avait raison sur le code et tort sur l'usage.

### Réussi : le message que l'on n'entend pas

> « Ajouté au panier » s'affiche deux secondes. Le lecteur d'écran se tait. La personne appuie trois fois et achète trois lampes.
> Correction : une zone `role="status"` présente dès l'ouverture de la page, où le message est écrit ensuite.

Une zone créée en même temps que son message n'est souvent pas lue.

### Contre-exemple : le module magique

> « Nous avons ajouté un module d'accessibilité en une ligne de code. Score : 98 sur 100. Le site est conforme. »

Aucun parcours essayé, aucune personne consultée. Le module ne donne pas de nom à un bouton muet, et un score n'est pas une conformité.

## Limites et modes d'échec

- Une personne qui voit et simule manque des usages. Inviter des personnes concernées, et les payer.
- Le comportement change selon le lecteur d'écran et le navigateur : noter les versions.
- Obligations légales : en Europe, de nombreux services aux consommateurs (commerce en ligne, banque, transport) sont concernés depuis le 28 juin 2025. Une entreprise de services de moins de 10 personnes et d'au plus 2 millions d'euros en est exemptée. Le secteur public et les grandes entreprises ont d'autres règles. Faire vérifier son cas.
- Accessible ne veut pas dire facile : un parcours absurde reste absurde au clavier.
