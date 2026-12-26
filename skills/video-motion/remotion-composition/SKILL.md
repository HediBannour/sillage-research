---
name: remotion-composition
description: Écrit ou corrige une composition Remotion qui rend la même vidéo à chaque fois, avec des données passées en props, une durée calculée, des polices et médias chargés à temps, et la question de la licence réglée d'abord. Utiliser quand on crée une vidéo en React avec Remotion, quand un rendu scintille, saute ou diffère de l'aperçu, ou quand on veut une vidéo par client. Ne pas utiliser pour une animation dans une page web, ni pour Motion Canvas ou Manim.
metadata:
  domain: video-motion
  version: "1.0"
---

# Composition Remotion

Remotion rend chaque image **séparément**, dans plusieurs onglets, dans le désordre. Tout ce qui dépend du temps qui passe, du hasard ou d'un chargement tardif donnera un film faux. Presque toutes les pannes viennent de là.

## Quand l'activer

- Une vidéo écrite en React, un gabarit alimenté par des données.
- « L'aperçu est bon, le fichier rendu clignote. »

## Quand ne pas l'activer

- Une animation d'interface : `motion-tool-choice`.
- Le plan n'existe pas encore : commencer par `video-scene-plan`.

## Procédure

### 1. Régler la licence avant le code

Remotion est gratuit pour une personne seule, une association ou une entreprise de **trois salariés au plus**. Au-delà, une licence d'entreprise est nécessaire. Le demander, l'écrire dans la réponse, et relire `LICENSE.md` du dépôt, car les conditions changent d'une version majeure à l'autre.

### 2. Tout tirer du numéro d'image

```tsx
const frame = useCurrentFrame();
const { fps } = useVideoConfig();
const opacity = interpolate(frame, [0, 0.4 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
```

- Écrire les durées en **secondes multipliées par `fps`**, jamais en images nues.
- Toujours borner avec `clamp`, sinon la valeur continue après la fin.
- Une `<Sequence from={…}>` remet le compteur à zéro pour ce qu'elle contient.

| Interdit | Pourquoi | À la place |
|---|---|---|
| `transition`, `@keyframes`, `animate-*` | Chaque image est rendue seule | `interpolate` ou `spring` |
| `Math.random()`, `Date.now()` | Change d'un onglet à l'autre | `random("graine")`, une date en props |
| `setTimeout`, `useEffect` qui anime | Le temps réel n'existe pas | Le numéro d'image |
| Balises `<img>` et `<video>` nues | L'image part avant leur chargement | `<Img>`, `<Video>` de `@remotion/media` |

### 3. Charger avant de rendre

Police, données et images retardent la capture avec `delayRender()` puis `continueRender()`, ou se chargent dans `calculateMetadata`. Les fichiers locaux passent par `staticFile("…")`.

### 4. Séparer le gabarit des données

Tout ce qui change entre deux vidéos est une prop, sérialisable en JSON. `calculateMetadata` calcule la durée à partir de ces props : une liste de trois lignes ne dure pas autant qu'une liste de neuf.

### 5. Éprouver les données gênantes

Avant la série, rendre une image fixe pour : le nom le plus long, une valeur nulle, zéro ligne, le maximum de lignes, un nombre négatif.

```bash
npx remotion still <entrée> <Composition> test.png --frame=90 --props=./cas-long.json
npx remotion render <entrée> <Composition> sortie.mp4 --props=./client.json
```

### 6. Regarder le fichier, pas l'aperçu

Rendre, puis ouvrir trois images : la première, le milieu d'une transition, la dernière. La première sert souvent de vignette : elle ne doit pas être vide.

### 7. Rendre

Le code, les commandes, la liste des cas essayés, ce qui n'a pas été rendu, et la situation de licence.

## Exemples

### Réussi : une liste de longueur inconnue

> `calculateMetadata` : 1,5 s d'ouverture, 0,8 s par ligne, 1,5 s de fin. Au-delà de sept lignes, on affiche « et 4 autres ». Essayé avec 0, 1, 7 et 11 lignes. Le cas 0 a une phrase dédiée.

Le gabarit survit aux vraies données.

### Réussi : trouver le scintillement

> Symptôme : des points sautent à chaque image. Cause : `Math.random()` dans le rendu, donc une position nouvelle par image. Correction : ``random(`point-${i}`)``. Contrôle : deux rendus de l'image 40 sont identiques octet pour octet.

La preuve est une comparaison, pas une impression.

### Contre-exemple : une page web déguisée

> Un composant avec `className="animate-fade-in"`, un `useEffect` qui compte avec `setInterval`, et une police Google chargée dans le CSS.

L'aperçu semble bon parce qu'il joue en temps réel. Le fichier final montre un texte figé dans une police de secours.

## Limites et modes d'échec

- Le rendu ouvre un navigateur : sur une petite machine, baisser `--concurrency` avant d'accuser le code.
- Une vidéo longue avec beaucoup de flous ou d'ombres peut prendre des minutes. Rendre d'abord en demi-taille avec `--scale=0.5`.
- L'API évolue vite. Vérifier les noms de composants dans la documentation de la version installée.
