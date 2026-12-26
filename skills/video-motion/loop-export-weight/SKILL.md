---
name: loop-export-weight
description: Choisit entre CSS, SVG, WebM, MP4, WebP animé et GIF pour une boucle courte, puis règle taille, cadence et compression jusqu'à tenir un budget de poids mesuré. Utiliser quand une animation doit aller dans une page, un README, un courriel ou une messagerie, ou quand un GIF pèse plusieurs mégaoctets. Ne pas utiliser pour une vidéo longue avec du son, ni pour choisir la bibliothèque qui la fabrique (voir motion-tool-choice).
metadata:
  domain: video-motion
  version: "1.0"
---

# Le bon format pour une boucle

Un GIF de six secondes pèse souvent dix fois le même contenu en MP4. Le format se choisit d'après **l'endroit où il sera lu**, pas d'après l'habitude.

## Quand l'activer

- « Mon GIF fait 14 Mo », une boucle pour un README, une page ou un courriel.

## Quand ne pas l'activer

- L'animation n'existe pas encore : `motion-tool-choice` choisit de quoi la fabriquer.
- L'animation se fait en CSS : un chargement, un survol. Aucun fichier ne sera plus léger.
- Vidéo longue ou sonore : lecteur vidéo classique.

## Procédure

### 1. Demander où elle sera lue

| Lieu | Premier choix | Repli |
|---|---|---|
| Page web | `<video autoplay muted loop playsinline>` en WebM ou MP4 | Image fixe en `poster` |
| README GitHub | MP4 téléversé dans l'éditeur, ou GIF | Image avec lien |
| Courriel | Image fixe avec un bouton de lecture | GIF, première image complète |
| Messagerie | MP4 | GIF |
| Forme simple, deux couleurs | SVG ou CSS | — |

Beaucoup de logiciels de courriel n'affichent que la **première image** d'un GIF : elle doit suffire.

### 2. Fixer un budget

Page web : 500 Ko, sous la ligne de flottaison et chargée à la demande. README : 3 Mo. Courriel : 1 Mo. Si la boucle est l'image principale de la page, mesurer son effet sur le temps d'affichage.

### 3. Réduire dans cet ordre

Chaque étape gagne plus que la suivante. Mesurer après chacune.

1. **Durée** : couper l'attente. Trois secondes suffisent souvent.
2. **Dimensions** : la taille affichée, au double au plus. Diviser la largeur par deux divise les pixels par quatre.
3. **Cadence** : 30 pour une vidéo, 12 à 20 pour un GIF.
4. **Couleurs** (GIF) : 64, puis 32. Un fond uni compresse bien, un dégradé très mal.
5. **Qualité** : en dernier.

### 4. Exporter

```bash
ffmpeg -i source.mov -an -vf "scale=1280:-2,fps=30" -c:v libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart boucle.mp4
ffmpeg -i source.mov -an -vf "scale=1280:-2,fps=30" -c:v libvpx-vp9 -crf 34 -b:v 0 boucle.webm
ffmpeg -i source.mov -vf "fps=15,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" boucle.gif
```

### 5. Fermer la boucle

La dernière image doit mener à la première : même position, même vitesse. Sinon, finir par une pause d'une seconde plutôt que par un saut.

### 6. Respecter les personnes

- Mouvement réduit demandé : afficher l'image fixe, ne pas lancer la lecture.
- Plus de cinq secondes de mouvement automatique : un bouton de pause.
- Moins de trois éclairs par seconde, toujours.
- Un texte de remplacement qui dit ce que l'on voit.

### 7. Rendre

Un tableau : format, dimensions, cadence, poids mesuré. Le format retenu et le code pour l'insérer.

## Exemples

### Réussi : 14 Mo devenus 280 Ko

> Capture d'interface, 9 s, 1920 pixels, GIF de 14 Mo sur une page. Coupée à 4 s, 1280 pixels, 30 images par seconde, MP4 : 280 Ko. `poster` de 31 Ko, lecture seulement à l'écran.

Le gain vient d'abord de la durée et du format.

### Réussi : garder le GIF

> README lu aussi dans un registre de paquets qui n'affiche pas les vidéos. GIF de 640 pixels, 12 images par seconde, 32 couleurs, 1,1 Mo. Première image parlante.

Le lieu impose le format, le budget règle le reste.

### Contre-exemple : baisser la qualité d'abord

> Même durée, même taille, qualité au plus bas : 9 Mo, et le texte est devenu illisible.

Le levier le plus faible a été utilisé en premier.

## Limites et modes d'échec

- Les ordres de grandeur dépendent du contenu : un film de neige ne compressera jamais comme une interface.
- La lecture automatique exige l'absence de son et peut être bloquée en économie d'énergie. Prévoir le `poster`.
- Un fichier transparent demande un traitement à part selon les navigateurs : essayer sur les vrais.
