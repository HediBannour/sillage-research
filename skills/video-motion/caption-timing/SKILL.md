---
name: caption-timing
description: Écrit, découpe et cale des sous-titres lisibles à partir d'une transcription, avec des règles de vitesse, de coupe et de placement, et une vérification chiffrée ligne par ligne. Utiliser quand on ajoute des sous-titres à une vidéo, quand ils défilent trop vite, ou quand une transcription automatique doit devenir un fichier SRT ou VTT. Ne pas utiliser pour traduire un film entier ni pour écrire le script lui-même.
metadata:
  domain: video-motion
  version: "1.0"
---

# Sous-titres lisibles

Beaucoup de vidéos sociales sont regardées sans le son. Les sous-titres sont alors la vidéo. Ils servent aussi les personnes sourdes, qui ont besoin des sons importants, pas seulement des mots.

## Quand l'activer

- Une transcription brute, un fichier SRT ou VTT à corriger, des sous-titres « trop rapides ».

## Quand ne pas l'activer

- Le script est trop long pour la vidéo : le raccourcir d'abord avec `video-scene-plan`.
- Il faut une transcription certifiée : c'est un métier.

## Procédure

### 1. Corriger le fond

Relire avec le son. Noms propres, chiffres, négations et homophones d'abord : c'est là que la transcription automatique ment. **Ne jamais changer le sens** ; retirer seulement les « euh » et les reprises.

### 2. Couper où l'on respire

- Deux lignes au plus, 42 caractères par ligne (32 en vertical).
- Couper après une ponctuation ou avant une conjonction. Jamais entre un article et son nom, un prénom et un nom, un nombre et son unité.
- Une idée par sous-titre.

### 3. Donner le temps de lire

| Mesure | Cible | Limite |
|---|---|---|
| Caractères par seconde | 12 à 15 | 17 |
| Durée d'un sous-titre | 1,2 à 5 s | jamais moins de 1 s |
| Écart entre deux | 0,08 s ou plus | 0 les fait clignoter |

Trop rapide : **condenser** la phrase, pas accélérer. « Il est tout à fait possible de » devient « On peut ».

### 4. Caler

Apparition sur la première syllabe, ou jusqu'à 0,1 s avant. Disparition après la fin de la phrase, mais avant un changement de plan s'il tombe dans la demi-seconde.

### 5. Placer

Au-dessus des boutons de la plateforme. En vertical, laisser libres les 20 % du bas et la colonne de droite. Fond ou contour assurant un contraste d'au moins 4,5 pour 1 sur **toutes** les images. Les faire monter quand ils cachent un visage ou un chiffre.

### 6. Mot à mot, avec mesure

Éclairer le mot prononcé aide à suivre. La phrase entière reste affichée ; un mot seul au milieu de l'écran empêche de relire. Aucun rebond, aucune couleur par mot.

### 7. Ajouter ce qui s'entend

« [Sonnerie] », « [Rires] », le nom de qui parle hors champ : seulement si cela change la compréhension.

### 8. Vérifier par le calcul, puis à l'œil

Pour chaque ligne : caractères, durée, vitesse. Signaler tout ce qui dépasse 17. Puis regarder une fois sans le son.

### 9. Rendre

Le fichier SRT ou VTT, la liste des lignes condensées avec leur version d'origine, les passages inaudibles marqués, jamais devinés.

## Exemples

### Réussi : condenser sans trahir

> Dit : « En fait, ce qu'on a remarqué, c'est que les gens, ils n'ouvraient quasiment jamais le deuxième mail. » 100 caractères en 3,1 s, soit 32 par seconde.
> Sous-titre : « Presque personne n'ouvrait / le deuxième mail. » 44 caractères, 14,2 par seconde.

Le « presque » est gardé : sans lui, l'affirmation devient fausse.

### Réussi : une coupe propre

> Avant : « Nous avons ouvert notre / atelier à Nantes en 2019 et / depuis ». Après : « Nous avons ouvert notre atelier / à Nantes en 2019. »

Chaque ligne se comprend seule.

### Contre-exemple : le mot qui saute

> Un mot énorme au centre, en jaune puis en vert, un nouveau toutes les 0,2 seconde, avec un rebond.

Impossible à relire, fatigant, et illisible pour une personne qui lit lentement.

## Limites et modes d'échec

- Les seuils viennent de l'usage professionnel, pas d'une loi. Un public jeune lit plus vite, un public âgé ou allophone moins.
- Un débit très rapide ne se condense pas toujours sans perte. Le dire, et proposer de ralentir l'image.
- Vérifier les zones masquées sur la plateforme réelle : elles changent.
