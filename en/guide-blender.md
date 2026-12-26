# From Blender to the web page

A 3D model is not heavy by nature: it is when it leaves Blender unprepared. This guide goes from the open scene to a compressed `.glb` file, then to a component that downloads it only when it comes close to the screen.

## 1. Prepare the model

Four steps settle most of the bad surprises.

- **Apply scale and rotation**: `Ctrl A`, then “Rotation & Scale”. Without it, an object stretched in Blender arrives distorted or badly lit.
- **Check the normals**: in edit mode, `A` then `Shift N`. A flipped face is invisible on the web, which shows only one side.
- **Keep materials simple**: a single Principled BSDF node per material. The glTF format carries color, metalness, roughness, normal and emission. A procedural Blender texture must first be baked into an image.
- **Round the edges**: a Bevel modifier with two or three segments. The edge is what catches the light; a perfectly sharp corner looks fake.

## 2. Export

In “File, Export, glTF 2.0”, choose **glTF Binary (.glb)**, tick **Apply Modifiers**, keep **+Y Up**, then open the compression section and turn on **Draco**, level 6. A model animated with shape keys is the exception: leave Apply Modifiers unticked, or they are not exported.

The same thing without opening the interface, useful in a production pipeline:

```python
# export.py, to run with: blender product.blend --background --python export.py
import bpy

bpy.ops.export_scene.gltf(
    filepath="product.glb",
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_cameras=False,
    export_lights=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
)
```

## 3. Slim it down

The open-source tool glTF Transform merges duplicates, shrinks textures and compresses everything. It also works on a model received from elsewhere.

```bash
npx @gltf-transform/cli inspect product.glb
npx @gltf-transform/cli optimize product.glb product.web.glb --compress draco --texture-compress webp --texture-size 1024
```

| Reference | Good | Needs work |
| --- | --- | --- |
| `.glb` file | under 1 MB | over 3 MB |
| Triangles | under 100,000 | over 500,000 |
| Materials | fewer than 10 | one per small part |
| Textures | 1,024 px per side | 4,096 px per side |

These thresholds are starting points for a page aimed at the general public, not a standard. The dial on this page weighs 52 KB with its sixty ticks, because they share two meshes.

## 4. Display

`ModelStage` takes care of the rest. Three.js, the glTF loader and the Draco decoder are requested only when the scene comes close to the screen. The model is framed from its real size, lit by a small studio, and everything is given back to the browser when the component goes away.

```tsx
import { ModelStage } from "@/components/sillage/effects/model-stage";

export function Product() {
  return <ModelStage src="/models/product.web.glb" label="Desk lamp, three-quarter view" className="h-[36rem] w-full" />;
}
```

The Draco decoder is served from the `three` package. If your build tool does not follow the `.wasm` files of a dependency, copy the folder `node_modules/three/examples/jsm/libs/draco/gltf/` into `public/draco/` and pass `decoderPath="/draco/"`.

## 5. Or in HTML, with Lume

Lume describes a 3D scene with tags. It is the shortest path for a page without React. The library is still in alpha: keep it for a prototype.

```html
<script type="module">
  import { defineElements } from "lume";
  defineElements();
</script>

<lume-scene webgl environment="/studio.jpg">
  <lume-camera-rig align-point="0.5 0.5" distance="400"></lume-camera-rig>
  <lume-gltf-model src="/models/product.web.glb" align-point="0.5 0.5" scale="120 120 120"></lume-gltf-model>
</lume-scene>
```

## Before you publish

- The page displays and reads without the 3D: the text never waits for the model.
- `label` describes the object. Someone who cannot see the scene knows what it shows.
- With reduced motion, the turntable does not spin by itself.
- The file was opened on a phone, not only on the computer that made it.
- The model belongs to you, or its license allows you to publish it.

```prompt
Add a 3D model to this page from a .glb file exported from Blender.

1. Inspect the file: npx @gltf-transform/cli inspect <file>.glb. Note the weight, the number of triangles, the materials and the size of the textures.
2. If it is over 1 MB, produce a lighter version: npx @gltf-transform/cli optimize <file>.glb <file>.web.glb --compress draco --texture-compress webp --texture-size 1024. Give the weight before and after. Do not replace the original.
3. Install the ModelStage component from Sillage Research (MIT license) and the three dependency. Put the lighter version in public/models/.
4. Show it with a label that describes the object, in one sentence, for someone who cannot see it.
5. Check in a real browser: the page can be read before the model arrives, the whole model is in frame, the arrow keys turn it, it does not spin by itself with reduced motion, and nothing stays loaded when you leave the page.
6. If a step fails, say which one and show the error. Do not write that it is verified without having opened it.
```

<!-- fr: 7b76714f327b -->
