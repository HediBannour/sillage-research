---
name: onboarding-first-value
description: Raccourcit le chemin entre l'inscription et le premier résultat utile, en mesurant où les gens s'arrêtent, en repoussant ce qui peut l'être et en partant de leurs vraies données. Utiliser quand beaucoup de comptes sont créés et peu reviennent, quand l'installation est longue, ou avant de refaire l'accueil d'un produit. Ne pas utiliser pour attirer plus de visites, ni pour former une nouvelle recrue.
metadata:
  domain: produit
  version: "1.0"
---

# Le premier résultat utile

Personne ne s'inscrit pour découvrir un produit. On s'inscrit pour obtenir quelque chose avant de refermer l'onglet. Une visite guidée en sept bulles est presque toujours le signe que ce quelque chose arrive trop tard.

## Quand l'activer

- « 1 000 inscrits, 80 actifs », une installation que les gens repoussent au lendemain.

## Quand ne pas l'activer

- Trop peu d'inscriptions pour voir un motif : regarder dix personnes, avec `usability-test-script`.
- Les gens restent un mois puis partent : `cohort-retention-read`.
- Ils s'arrêtent dans un formulaire précis : `form-completion-audit`.

## Procédure

### 1. Définir le premier résultat

Un fait observable qui prouve que le produit a servi : « a vu une relance prête pour sa propre facture ». Pas « a terminé la visite ». Vérifier dans les données : les personnes qui l'ont atteint reviennent-elles davantage ? C'est un indice, pas une preuve de cause.

### 2. Chronométrer la réalité

Avec un compte neuf, un téléphone et un vrai fichier. Compter étapes, champs, courriels à ouvrir, décisions à prendre. Noter le temps jusqu'au premier résultat.

### 3. Trouver la chute

| Étape | Arrivés | Passés | Temps médian |
|---|---|---|---|

Prendre la **plus grande perte en personnes**, pas en pourcentage. Lire cinq parcours réels à cet endroit.

### 4. Classer chaque étape

- **Nécessaire avant** : sans elle, aucun résultat.
- **Nécessaire après** : mot de passe, équipe, logo, facturation. Elle descend.
- **Déductible** : fuseau, langue, secteur d'après le fichier. On la propose remplie.
- **Pour nous** : « Comment nous avez-vous connus ? » Elle sort, ou devient facultative à la fin.

### 5. Montrer avec leurs données

Un exemple prêt aide à comprendre, mais il n'est pas le résultat. Le chemin court : l'exemple est déjà là, un bouton « Avec mon fichier ». Quand c'est impossible, une saisie d'une seule ligne.

### 6. Aider au moment du blocage

Pas de visite. Une aide au bon endroit, déclenchée par une hésitation réelle. Pour les cas difficiles, une personne : au début, installer à la place du client apprend plus que tout.

### 7. Mesurer le bon délai

Part des inscrits qui atteignent le premier résultat **en une séance**, et retour à sept jours. Changer une chose à la fois. Avec peu de monde, comparer des semaines et le dire.

### 8. Rendre

La définition, le chemin actuel chronométré, la chute principale avec des cas réels, le chemin proposé, ce qui est déplacé ou retiré, la mesure.

## Exemples

### Réussi : onze étapes devenues quatre

> Premier résultat : voir le planning de la semaine. Avant : 11 étapes, 14 minutes. Équipe, logo et horaires d'ouverture demandés **avant**. Après : importer ou coller cinq noms, choisir un modèle, voir le planning. Le reste arrive au moment de partager. 3 minutes.

### Réussi : le blocage n'était pas là

> La chute se situe au courriel de confirmation : 38 % n'y cliquent jamais. La confirmation passe après le premier résultat, exigée seulement pour envoyer.

### Contre-exemple : la visite en sept bulles

> « Voici le menu ! » « Voici vos réglages ! » `Suivant` `Suivant` `Passer`. Puis une page vide.

On a montré l'écran, pas le résultat.

## Limites et modes d'échec

- Dans un produit d'équipe, le premier résultat dépend d'autres personnes : mesurer aussi l'arrivée de la deuxième.
- Retarder la vérification d'une adresse peut ouvrir la porte aux abus : garder une limite avant l'envoi.
- Un premier résultat rapide n'en garantit pas un deuxième.
