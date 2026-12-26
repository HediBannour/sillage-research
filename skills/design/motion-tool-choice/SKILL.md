---
name: motion-tool-choice
description: Choisit l'outil d'animation adapté (CSS, Web Animations, Motion, anime.js, Lottie, canvas, Remotion, Motion Canvas, Manim, GIF) d'après la sortie attendue, la personne qui l'animera et le poids acceptable, au lieu de prendre la bibliothèque la plus connue. Utiliser quand on demande une animation, un motion design, une vidéo par le code, ou quand on hésite entre deux bibliothèques. Ne pas utiliser pour régler durées et courbes d'une animation existante (voir motion-audit), pour choisir le format d'un fichier déjà animé (voir loop-export-weight), ni pour un montage vidéo classique.
metadata:
  domain: design
  version: "1.0"
---

# Choisir l'outil d'animation

L'erreur coûteuse n'est pas une mauvaise courbe, c'est un moteur vidéo pour animer un bouton, ou une bibliothèque d'interface pour produire un film. La **sortie** décide d'abord ; le reste n'est qu'un départage.

## Quand l'activer

- « Fais-moi une animation de… », « il nous faut du motion design », « une vidéo générée par le code ».
- Une dépendance d'animation apparaît dans une relecture.
- Deux outils font la même chose dans le projet.

## Quand ne pas l'activer

- L'outil est choisi et fonctionne : régler le mouvement avec `motion-audit`.
- L'animation existe et pèse trop lourd, ou il faut choisir le format du fichier : `loop-export-weight`.
- Montage d'images filmées : un logiciel de montage ira plus vite.

## Procédure

### 1. Nommer la sortie

| Sortie | Famille |
|---|---|
| Interface vivante, qui répond à un geste | A |
| Illustration animée par un designer, jouée dans une page | B |
| Surface de dessin : schéma, éditeur, des centaines d'objets | C |
| Fichier vidéo ou GIF | D |

Une demande qui couvre deux sorties (« le même logo dans l'appli et en vidéo ») donne **deux outils et une seule source**, pas un compromis.

### 2. Prendre le premier outil suffisant de la famille

S'arrêter à la première ligne qui répond au besoin.

**A. Interface**
1. CSS : changement d'état, ouverture, survol, chargement.
2. Web Animations (`element.animate`) : valeurs calculées, enchaînement, annulation.
3. ola : interpoler un nombre, rien d'autre.
4. Motion : geste, ressort interrompu, élément qui change de place dans l'arbre React.
5. anime.js : chronologie longue, tracés SVG, hors React.

**B. Illustration** — Lottie, si et seulement si un designer livre un fichier After Effects et le modifiera encore. Sinon, SVG et CSS.

**C. Surface de dessin**
1. SVG jusqu'à quelques centaines de nœuds : accessible, inspectable.
2. Konva : objets sélectionnables, déplacés, transformés.
3. Two.js : même dessin rendu en SVG, canvas ou WebGL.

**D. Fichier**
1. Remotion : habillage, données, variantes en série, équipe React. **Licence à vérifier** : gratuite pour un particulier ou une entreprise jusqu'à 3 salariés, payante au-delà.
2. Motion Canvas : explication pas à pas synchronisée à une voix.
3. Manim : démonstration mathématique, en Python.
4. gifenc : GIF court produit dans le navigateur. Au-delà de quelques secondes, livrer une vidéo.

### 3. Peser

Lire `references/outils.md` : poids mesuré, licence, dernière activité, piège connu. Règle : **une dépendance d'animation doit servir au moins trois endroits**, ou permettre un geste impossible autrement. Sinon, descendre d'une ligne à l'étape 2.

Refaire la mesure avant de décider : les versions et les licences changent.

### 4. Éliminer par l'usage

- **Qui modifiera l'animation dans six mois ?** Un designer sans code écarte tout sauf B.
- **Le mouvement réduit est-il possible ?** Une vidéo exige une image fixe et un bouton pause.
- **Le rendu doit-il être reproductible ?** Pour une vidéo, écarter tout ce qui dépend de l'horloge réelle : chaque image doit se calculer depuis son numéro.

### 5. Essayer le point dur avant d'adopter

Construire en premier la partie qui peut échouer : le geste interrompu, l'export à la bonne cadence, la police embarquée, le fichier Lottie réel avec ses effets. Une démonstration du cas facile ne prouve rien.

### 6. Rendre

Quatre lignes : sortie, outil et version, ce qu'il coûte (poids, licence, compétence), l'outil juste en dessous et pourquoi il ne suffit pas. Puis l'essai du point dur.

## Exemples

### Réussi : l'outil d'en dessous suffit

> Demande : « installe Motion pour animer l'ouverture de nos trois menus ». Sortie : interface. CSS suffit : `@starting-style`, `scale`, `transition-behavior: allow-discrete`.
> **Aucune dépendance.** Motion coûterait 57 ko compressés avec React et deviendrait utile si une carte devait glisser d'une colonne à l'autre.

La ligne du dessous est essayée d'abord, et la condition qui ferait changer d'avis est écrite.

### Réussi : une source, deux sorties

> Demande : le résultat trimestriel animé dans l'appli **et** en vidéo pour le comité. Interface : SVG et CSS. Vidéo : Remotion, équipe de 40 salariés, donc **licence entreprise à acheter, décision à prendre avant de coder**. Source commune : le même fichier de données et la même fonction d'échelle.
> Point dur essayé : la police maison, à l'export, à la bonne graisse.

La licence remonte avant le code, pas après la livraison.

### Contre-exemple : la pile de démonstration

> « Pour un motion design de qualité, j'installe Motion, anime.js, Lottie et un moteur 3D, et j'ajoute des particules. »

Aucune sortie nommée, quatre moteurs qui se recouvrent, environ 200 ko avant la première animation. L'outil le plus connu a remplacé la question.

## Limites et modes d'échec

- Les chiffres de `references/outils.md` sont datés. Au-delà de six mois, les tenir pour des ordres de grandeur.
- Une équipe qui maîtrise déjà un outil de la bonne famille a raison de le garder, même s'il pèse un peu plus.
- La licence résumée ici n'est pas un avis juridique : lire le texte de la version installée.
- « Pas de dépendance » peut devenir un dogme. Récrire un ressort interruptible ou un lecteur After Effects coûte plus cher que la bibliothèque.
