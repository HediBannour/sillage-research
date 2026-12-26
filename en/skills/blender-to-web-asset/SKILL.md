---
name: blender-to-web-asset
description: Prepares a Blender object for a web page with a budget of weight, triangles and textures set in advance, a controlled glTF export and a check in the real page. Use when a model is too heavy, black, distorted or tiny once in the browser, or before starting a model meant for the web. Do not use for a still image rendered in Blender, or for a purely mathematical effect.
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-9a3d93911778"
---

# From Blender to the page

A model for the web is not a lightened render model: it is an object designed to load in two seconds and be seen at a single size.

## When to use it

- “The GLB weighs 48 MB”, “it shows up all black”, “we have an object to show in 3D on the page”.

## When not to use it

- The object does not turn and reacts to nothing: a rendered image is more beautiful and a hundred times lighter.
- Noise, wave, halo: that is a shader, see `shader-in-product`.

## Procedure

### 1. Ask what the 3D is for

Turning around a product, choosing a material, understanding an assembly. If the answer is “to look modern”, suggest the image.

### 2. Set the budget before opening Blender

| Element | Main object | Secondary object |
|---|---|---|
| Compressed file | 1 MB | 200 KB |
| Triangles | 50,000 to 100,000 | 5,000 to 20,000 |
| Textures | 1 or 2 at 1024 | 1 at 512 |
| Materials | 4 | 1 |

### 3. Clean up in Blender

- Apply rotation and scale, one real meter for one meter, origin at the intended center of rotation.
- Apply the modifiers, delete what is never seen (undersides, inner screws).
- Merge what shares a material: one draw call per material and per object.
- Materials in **Principled BSDF** only. Noise and ramp nodes do not export: bake them into a texture.
- Fine relief: a baked normal map, not triangles.

### 4. Export as GLB

Binary format, normals and UVs checked, cameras and lights unchecked, Draco compression if the geometry makes up most of the weight. If it is the textures, converting them to WebP or KTX2 changes far more.

### 5. Look at what the file contains

```bash
npx @gltf-transform/cli inspect model.glb
npx @gltf-transform/cli optimize model.glb output.glb --compress draco --texture-compress webp
```

Read the triangles, the size of the textures, the number of materials. Compare with the budget **before** blaming the page.

### 6. Check in the page

| Symptom | Usual cause |
|---|---|
| All black | No light or environment, or metal with nothing to reflect |
| Washed out or too dark | Color space or tone mapping |
| Tiny or giant | Scale not applied |
| Missing faces | Flipped normals |
| Long empty wait | Nothing to look at while it loads |

Try it on an average phone, not only on the computer used for modeling.

### 7. Plan for what is not the 3D

A still image during loading, without WebGL and in reduced motion. A description in text. Rendering on demand: nothing is redrawn when nothing moves.

### 8. Deliver

The budget, the measurements before and after, the file, the export settings, and the devices really tried.

## Examples

### Good: 48 MB turned into 900 KB

> Inspection: 2.1 million triangles, 1.6 of them in invisible screws, and five textures at 4096. Screws deleted, relief baked into normals, two textures at 1024 in WebP, Draco. Result: 74,000 triangles, 900 KB.

The measurement pointed to the screws. Nobody would have looked for them.

### Good: giving up on 3D

> A bottle seen from the front, without rotation, in the middle of a sales page. Answer: a Blender render in AVIF, 90 KB, sharp on every screen.

### Counterexample: export and hope

> The render model is exported as is, procedural materials included. It arrives gray, weighs 60 MB and freezes the phone. A loading indicator is added.

The indicator decorates the problem.

## Limits and failure modes

- The budgets assume one object per page. A full scene has to be loaded in pieces.
- Draco reduces the download, not the memory nor the decompression time.
- Glass and translucent materials are expensive and differ from one engine to another: try them early.
