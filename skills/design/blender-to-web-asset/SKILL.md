---
name: blender-to-web-asset
description: Prépare un objet Blender pour une page web avec un budget de poids, de triangles et de textures fixé d'avance, un export glTF contrôlé et une vérification dans la page réelle. Utiliser quand un modèle est trop lourd, noir, déformé ou minuscule une fois dans le navigateur, ou avant de lancer une modélisation destinée au web. Ne pas utiliser pour une image fixe rendue dans Blender, ni pour un effet purement mathématique.
metadata:
  domain: design
  version: "1.0"
---

# De Blender à la page

Un modèle pour le web n'est pas un modèle de rendu allégé : c'est un objet pensé pour être chargé en deux secondes et vu à une seule taille.

## Quand l'activer

- « Le GLB fait 48 Mo », « il apparaît tout noir », « on a un objet à montrer en 3D sur la page ».

## Quand ne pas l'activer

- L'objet ne tourne pas et ne réagit à rien : une image rendue est plus belle et cent fois plus légère.
- Bruit, onde, halo : c'est un shader, voir `shader-in-product`.

## Procédure

### 1. Demander à quoi sert la 3D

Tourner autour d'un produit, choisir une matière, comprendre un assemblage. Si la réponse est « faire moderne », proposer l'image.

### 2. Fixer le budget avant d'ouvrir Blender

| Élément | Objet principal | Objet secondaire |
|---|---|---|
| Fichier compressé | 1 Mo | 200 Ko |
| Triangles | 50 000 à 100 000 | 5 000 à 20 000 |
| Textures | 1 ou 2 en 1024 | 1 en 512 |
| Matières | 4 | 1 |

### 3. Nettoyer dans Blender

- Appliquer rotation et échelle, un mètre réel pour un mètre, origine au centre de rotation voulu.
- Appliquer les modificateurs, supprimer ce qui ne se voit jamais (dessous, vis intérieures).
- Fusionner ce qui partage une matière : un appel de dessin par matière et par objet.
- Matières en **Principled BSDF** seulement. Les nœuds de bruit et de rampe ne s'exportent pas : les cuire en texture.
- Relief fin : une carte de normales cuite, pas des triangles.

### 4. Exporter en GLB

Format binaire, normales et UV cochées, caméras et lumières décochées, compression Draco si la géométrie domine le poids. Si ce sont les textures, les convertir en WebP ou KTX2 change bien davantage.

### 5. Regarder ce que contient le fichier

```bash
npx @gltf-transform/cli inspect modele.glb
npx @gltf-transform/cli optimize modele.glb sortie.glb --compress draco --texture-compress webp
```

Lire triangles, taille des textures, nombre de matières. Comparer au budget **avant** d'accuser la page.

### 6. Vérifier dans la page

| Symptôme | Cause habituelle |
|---|---|
| Tout noir | Aucune lumière ni environnement, ou métal sans rien à refléter |
| Délavé ou trop sombre | Espace de couleur ou réglage de tons |
| Minuscule ou géant | Échelle non appliquée |
| Faces absentes | Normales retournées |
| Longue attente vide | Aucun repère pendant le chargement |

Essayer sur un téléphone moyen, pas seulement sur l'ordinateur qui a servi à modéliser.

### 7. Prévoir ce qui n'est pas la 3D

Une image fixe pendant le chargement, sans WebGL et en mouvement réduit. Une description en texte. Un rendu à la demande : rien ne se redessine quand rien ne bouge.

### 8. Rendre

Le budget, les mesures avant et après, le fichier, les réglages d'export, et les appareils réellement essayés.

## Exemples

### Réussi : 48 Mo devenus 900 Ko

> Inspection : 2,1 millions de triangles, dont 1,6 dans des vis invisibles, et cinq textures en 4096. Vis supprimées, relief cuit en normales, deux textures en 1024 au format WebP, Draco. Résultat : 74 000 triangles, 900 Ko.

La mesure a désigné les vis. Personne ne les aurait cherchées.

### Réussi : renoncer à la 3D

> Une bouteille vue de face, sans rotation, au milieu d'une page de vente. Réponse : un rendu Blender en AVIF, 90 Ko, net sur tous les écrans.

### Contre-exemple : exporter et espérer

> Le modèle de rendu est exporté tel quel, matières procédurales comprises. Il arrive gris, pèse 60 Mo et fige le téléphone. On ajoute un indicateur de chargement.

L'indicateur décore le problème.

## Limites et modes d'échec

- Les budgets supposent un objet par page. Une scène complète demande de charger par morceaux.
- Draco réduit le téléchargement, pas la mémoire ni le temps de décompression.
- Le verre et les matières translucides coûtent cher et diffèrent selon le moteur : essayer tôt.
