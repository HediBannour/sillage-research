# De Blender à la page web

Un modèle 3D n'est pas lourd par nature : il l'est quand il sort de Blender sans préparation. Ce guide va de la scène ouverte à un fichier `.glb` compressé, puis à un composant qui ne le télécharge que lorsqu'il approche de l'écran.

## 1. Préparer le modèle

Quatre gestes règlent la plupart des mauvaises surprises.

- **Appliquer l'échelle et la rotation** : `Ctrl A`, puis « Rotation & Scale ». Sans cela, un objet étiré dans Blender arrive déformé ou mal éclairé.
- **Vérifier les normales** : en mode édition, `A` puis `Maj N`. Une face retournée est invisible sur le web, qui n'affiche qu'un côté.
- **Garder des matériaux simples** : un seul nœud Principled BSDF par matériau. Le format glTF emporte la couleur, le métal, la rugosité, la normale et l'émission. Une texture procédurale de Blender doit d'abord être cuite en image.
- **Arrondir les arêtes** : un modificateur Bevel de deux ou trois segments. C'est l'arête qui accroche la lumière ; un angle parfaitement vif paraît faux.

## 2. Exporter

Dans « File, Export, glTF 2.0 », choisir **glTF Binary (.glb)**, cocher **Apply Modifiers**, garder **+Y Up**, puis ouvrir la section de compression et activer **Draco**, niveau 6. Un modèle animé par des clés de forme (« Shape Keys ») fait exception : laisser Apply Modifiers décoché, sinon elles ne partent pas.

La même chose sans ouvrir l'interface, utile dans une chaîne de production :

```python
# export.py, à lancer avec : blender produit.blend --background --python export.py
import bpy

bpy.ops.export_scene.gltf(
    filepath="produit.glb",
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_cameras=False,
    export_lights=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
)
```

## 3. Alléger

L'outil libre glTF Transform fusionne les doublons, réduit les textures et compresse le tout. Il fonctionne aussi sur un modèle reçu d'ailleurs.

```bash
npx @gltf-transform/cli inspect produit.glb
npx @gltf-transform/cli optimize produit.glb produit.web.glb --compress draco --texture-compress webp --texture-size 1024
```

| Repère | Bon | À revoir |
| --- | --- | --- |
| Fichier `.glb` | moins de 1 Mo | plus de 3 Mo |
| Triangles | moins de 100 000 | plus de 500 000 |
| Matériaux | moins de 10 | un par petite pièce |
| Textures | 1 024 px de côté | 4 096 px de côté |

Ces seuils sont des points de départ pour une page grand public, pas une norme. La molette de cette page pèse 52 ko avec ses soixante graduations, parce qu'elles partagent deux maillages.

## 4. Afficher

`ModelStage` s'occupe du reste. Three.js, le lecteur glTF et le décodeur Draco ne sont demandés que lorsque la scène approche de l'écran. Le modèle est cadré d'après sa taille réelle, éclairé par un petit studio, et tout est rendu au navigateur quand le composant disparaît.

```tsx
import { ModelStage } from "@/components/sillage/effects/model-stage";

export function Produit() {
  return <ModelStage src="/models/produit.web.glb" label="Lampe de bureau, vue de trois quarts" className="h-[36rem] w-full" />;
}
```

Le décodeur Draco est servi depuis le paquet `three`. Si votre outil de build ne suit pas les fichiers `.wasm` d'une dépendance, copiez le dossier `node_modules/three/examples/jsm/libs/draco/gltf/` dans `public/draco/` et passez `decoderPath="/draco/"`.

## 5. Ou en HTML, avec Lume

Lume décrit une scène 3D avec des balises. C'est le chemin le plus court pour une page sans React. La bibliothèque est encore en version alpha : à garder pour un prototype.

```html
<script type="module">
  import { defineElements } from "lume";
  defineElements();
</script>

<lume-scene webgl environment="/studio.jpg">
  <lume-camera-rig align-point="0.5 0.5" distance="400"></lume-camera-rig>
  <lume-gltf-model src="/models/produit.web.glb" align-point="0.5 0.5" scale="120 120 120"></lume-gltf-model>
</lume-scene>
```

## Avant de publier

- La page s'affiche et se lit sans la 3D : le texte n'attend jamais le modèle.
- `label` décrit l'objet. Une personne qui ne voit pas la scène sait ce qu'elle montre.
- En mouvement réduit, le plateau ne tourne pas seul.
- Le fichier a été ouvert sur un téléphone, pas seulement sur l'ordinateur qui l'a fabriqué.
- Le modèle vous appartient, ou sa licence permet de le publier.

```prompt
Ajoute un modèle 3D à cette page à partir d'un fichier .glb exporté de Blender.

1. Inspecte le fichier : npx @gltf-transform/cli inspect <fichier>.glb. Note le poids, le nombre de triangles, les matériaux et la taille des textures.
2. S'il dépasse 1 Mo, produis une version allégée : npx @gltf-transform/cli optimize <fichier>.glb <fichier>.web.glb --compress draco --texture-compress webp --texture-size 1024. Donne le poids avant et après. Ne remplace pas l'original.
3. Installe le composant ModelStage de Sillage Research (licence MIT) et la dépendance three. Place la version allégée dans public/models/.
4. Affiche-la avec un label qui décrit l'objet, en une phrase, pour une personne qui ne la voit pas.
5. Vérifie dans un vrai navigateur : la page se lit avant l'arrivée du modèle, le modèle est cadré en entier, les flèches du clavier le font tourner, il ne tourne pas seul en mouvement réduit, et rien ne reste chargé quand on quitte la page.
6. Si une étape échoue, dis laquelle et montre l'erreur. N'écris pas que c'est vérifié sans l'avoir ouvert.
```
