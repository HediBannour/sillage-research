---
name: motion-canvas-explainer
description: Construit un film explicatif avec Motion Canvas (code qui change, trajet d'une requête, architecture) où chaque mouvement correspond à une idée et se cale sur la voix par des événements nommés, pas par des secondes devinées. Utiliser quand on explique du code, un protocole ou un système en vidéo avec une voix. Ne pas utiliser pour une courbe ou un seuil calculé (voir manim-system-diagram), des vidéos en série à partir de données (voir remotion-composition), ni pour animer une page.
metadata:
  domain: video-motion
  version: "1.0"
---

# Explication filmée avec Motion Canvas

Une scène Motion Canvas est une fonction qui avance. `yield*` veut dire « joue ceci, puis continue ». Bien écrite, elle se lit comme l'explication elle-même.

## Quand l'activer

- « Explique ce correctif », « montre comment marche notre cache », un article qui a besoin de deux minutes de film.

## Quand ne pas l'activer

- Une vidéo par client ou par version : `remotion-composition`.
- Une courbe ou une démonstration mathématique : `manim-system-diagram`.
- Un schéma fixe suffit : si rien ne change dans l'explication, ne rien animer.

## Procédure

### 1. Écrire l'explication d'abord

Le texte de la voix, à haute voix, puis marquer chaque endroit où **l'image doit changer** pour que la phrase soit vraie. Ces endroits deviennent les événements. Moins de huit par minute.

### 2. Nommer les événements

```tsx
yield* waitUntil("requete part");
yield* chain(packet().position(cache, 0.6), hit().opacity(1, 0.2));
yield* waitUntil("le cache repond");
```

`waitUntil("nom")` apparaît dans l'éditeur, où l'on fait glisser l'instant sur la piste audio. Aucun `waitFor(3.14)` deviné. Si la voix est refaite, on déplace les repères, pas le code.

### 3. Donner une identité à chaque objet

Un objet garde sa place, sa couleur et son nom du début à la fin. Il **se déplace**, il ne disparaît pas pour réapparaître ailleurs. Une seule couleur vive, réservée à ce dont parle la phrase en cours.

### 4. Bouger pour une raison

| Ce que dit la phrase | Mouvement |
|---|---|
| « envoie », « passe par » | Un point suit un lien |
| « devient » | La même forme change |
| « contient » | Une boîte s'ouvre autour |
| « remplace » | L'ancien s'éteint, le nouveau prend sa place exacte |

Entrées et sorties entre 0,2 et 0,6 s. `all()` pour ce qui est une seule idée, `chain()` pour une cause puis son effet.

### 5. Montrer du code sans noyer

- Huit à douze lignes à l'écran, police d'au moins 28 pixels en 1080p.
- Modifier avec `insert`, `remove`, `replace` : les lignes inchangées restent en place.
- Une ligne en cause, les autres à 30 % d'opacité, **pas** l'inverse.

### 6. Tester trois fois

Sans le son : comprend-on l'ordre ? Sur un téléphone : lit-on le code ? À vitesse 1,5 : une étape est-elle sautée ?

### 7. Rendre

La scène, la liste des événements face au texte de la voix, l'exporteur choisi (vidéo avec FFmpeg, ou suite d'images), et la durée totale.

## Exemples

### Réussi : une panne en trois événements

> « La requête part » : un point quitte le navigateur. « Le cache ne sait pas » : le point s'arrête, la boîte reste vide. « Il demande à la base, puis retient » : le point continue, et une copie reste dans la boîte.

La seconde moitié rejoue la même scène avec la boîte pleine : le point s'arrête en chemin. L'économie se voit.

### Réussi : un correctif de deux lignes

> Neuf lignes affichées. `replace` change la condition, les huit autres ne bougent pas. L'événement « la limite est incluse » allume la valeur 100 dans l'exemple à droite.

On lit une différence, pas deux fichiers.

### Contre-exemple : tout bouge

> Les boîtes entrent en rebondissant, les flèches clignotent, chaque mot de la voix apparaît à l'écran, la caméra tourne.

Rien ne désigne ce qu'il faut regarder. Le mouvement a remplacé l'explication.

## Limites et modes d'échec

- Le rendu part de l'éditeur. Pour une chaîne sans personne devant l'écran, un autre outil convient mieux.
- Les versions s'espacent : la dernière publiée au moment d'écrire est la 3.17.2, de décembre 2024. Figer la version et l'écrire dans le projet.
- Le fichier final ne contient l'audio que si la piste est déclarée dans le projet et l'option activée à l'export.
