<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Effects & 3D Shaders

[English](README.en.md)

Lumière, matière et volume, calculés à l'écran. Chaque effet se met en pause hors champ.

## Lumière et matière

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`AuroraRibbonShader`](./aurora-ribbon-shader.tsx) | Un ruban de lumière qui se plie lentement, à très faible intensité, derrière un titre ou un chiffre. | Shader |
| [`BorderBeam`](./border-beam.tsx) | Un trait fin qui suit la bordure de son parent : il tourne pendant un travail, ou mesure un avancement. | Canvas, Attente |
| [`BrushedMetal`](./brushed-metal.tsx) | Un métal brossé dont le reflet tourne avec le pointeur, en travers des rayures, comme sur une vraie pièce usinée. | Shader, Pointeur |
| [`DitherImage`](./dither-image.tsx) | Une image imprimée avec l'encre de la page : points de journal, grains, lignes de gravure ou caractères. Une loupe lui rend ses couleurs. | Shader, Image, Pointeur |
| [`HoloCardTilt`](./holo-card-tilt.tsx) | Une carte qui s'incline sous le pointeur, avec le reflet en travers d'un métal gravé. | Shader, 3D, Pointeur |
| [`LiquidChromeSphere`](./liquid-chrome-sphere.tsx) | Une bille de métal liquide éclairée comme en studio : ses reflets tournent et sa surface monte vers le pointeur. | Shader, 3D, Pointeur |
| [`LiquidGooey`](./liquid-gooey.tsx) | Une masse de liquide dont les gouttes se fondent et se déchirent. Le pointeur en emporte une, un appui repousse les autres. | Shader, Pointeur |
| [`ModelStage`](./model-stage.tsx) | Un modèle glTF sorti de Blender, sur un plateau tournant : on le fait pivoter, il garde son élan. | 3D, Geste, Clavier |
| [`OpticalGlassPrism`](./optical-glass-prism.tsx) | Un bloc de verre qui tourne : il plie les fils tendus derrière lui, et sépare à peine leurs couleurs. | Shader, 3D, Pointeur |

## Grain et dégradés

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`DitherGradient`](./dither-gradient.tsx) | Un dégradé qui ondule, rendu en points comme sur un écran à deux couleurs. | Shader, Pointeur |
| [`FlutedGlass`](./fluted-glass.tsx) | Deux lumières lentes vues à travers un verre cannelé. Le pointeur en porte une troisième. | Shader, Pointeur |
| [`GrainVeil`](./grain-veil.tsx) | Un grain de pellicule posé sur ce que vous voulez, en CSS seul. Il casse les bandes d'un dégradé et donne une matière à un aplat. | CSS seul, Image |
| [`MeshGradient`](./mesh-gradient.tsx) | Trois lumières qui se fondent sur un fond et dérivent lentement, avec un grain de papier photo. | Shader, Pointeur |
| [`SilkFolds`](./silk-folds.tsx) | Une étoffe drapée où passe un souffle. La main y appuie, les plis s'écartent. | Shader, Pointeur |
| [`WindowLight`](./window-light.tsx) | La lumière d'une fenêtre sur un mur, avec l'ombre d'une branche. L'heure en change la pente et la teinte. | Shader |

## Fonds et champs

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`ContourField`](./contour-field.tsx) | Les courbes de niveau d'un terrain qui respire. Le pointeur y soulève une colline. | Shader, Pointeur |
| [`KineticDotMatrix`](./kinetic-dot-matrix.tsx) | Une nappe de points en perspective. Le pointeur y laisse un sillage dont la hauteur suit sa vitesse. | 3D, Pointeur, Canvas |
| [`MagneticFieldLines`](./magnetic-field-lines.tsx) | Les lignes de champ entre des pôles qu'on déplace. Une lumière les parcourt, du plus vers le moins. | Shader, Pointeur, Clavier |
| [`ReliefGlobe`](./relief-globe.tsx) | Un globe en relief que l'on fait tourner, et dont chaque point s'ouvre. | Shader, Pointeur, Navigation |
| [`SignalGrid`](./signal-grid.tsx) | Un fond fait de mesures : chaque repère s'incline selon une valeur, le pointeur les attire. | Shader, Mesure, Pointeur |

## Agents et voix

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`BotAvatars`](./bot-avatars.tsx) | Des visages d'agents nés de leur nom. Ils suivent le pointeur du regard, clignent, et changent de tête avec leur état. | SVG, Pointeur, Attente |
| [`OrbitalRings`](./orbital-rings.tsx) | Un anneau gradué par tâche, qui tourne dans l'espace. La partie allumée est l'avancement réel. | 3D, Statut, Canvas |
| [`ThinkingOrb`](./thinking-orb.tsx) | L'état d'un agent en un relief : il s'échauffe quand l'agent travaille, ses courbes viennent quand il écoute et partent quand il répond. | Shader, Attente |
| [`VoiceGlow`](./voice-glow.tsx) | Un filament que la voix échauffe : chaque zone du spectre éclaire son segment, et la lumière porte autour. | Shader, Micro |
| [`VoiceSonar`](./voice-sonar.tsx) | Qui parle, et avec quelle force : les ondes viennent quand l'agent écoute, partent quand il répond. | Shader, Micro |

## Images et passages

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`MosaicReveal`](./mosaic-reveal.tsx) | Une image en remplace une autre par carreaux qui se divisent jusqu'à la netteté. | Shader, Image |
| [`PixelNoiseDissolve`](./pixel-noise-dissolve.tsx) | Un contenu se dissout dans le suivant, grain par grain : texte, image ou interface entière. | CSS seul, Image |
| [`WaveTransition`](./wave-transition.tsx) | Une vue en recouvre une autre comme une marée, depuis l'endroit du clic. | Canvas, Navigation |

## Texte et chiffres

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`ParticleText`](./particle-text.tsx) | Un mot fait de points. Le pointeur les écarte, ils reviennent ; le mot change, ils vont dessiner le suivant. | Canvas, Pointeur, Texte |
| [`RollingNumber`](./rolling-number.tsx) | Un nombre dont les chiffres roulent dans le sens du changement, les unités d'abord. Le reste glisse pour faire la place. | CSS seul, Texte, Mesure |
| [`WeightWave`](./weight-wave.tsx) | La graisse des lettres suit le pointeur. Chacune garde sa largeur exacte : la ligne ne bouge pas d'un pixel. | CSS seul, Texte, Pointeur |
| [`WordMorph`](./word-morph.tsx) | Un mot devient un autre. Les lettres qu'ils partagent glissent à leur nouvelle place, les autres s'effacent ou apparaissent. | CSS seul, Texte, Statut |

Chaque composant a sa fiche dans `<nom>.meta.json` : quand l'employer, quand l'éviter, accessibilité, clavier.
