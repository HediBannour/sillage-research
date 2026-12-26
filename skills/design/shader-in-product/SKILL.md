---
name: shader-in-product
description: Met un shader ou une scène canvas en production dans une interface sans la ralentir ni la vider de son sens. Vérifie que l'effet porte une information, fixe un budget GPU, impose pause, repli statique, mouvement réduit et démontage complet. Utiliser quand on ajoute WebGL, WebGPU, canvas animé, fond génératif, ou quand un tel effet chauffe, fuit ou saccade. Ne pas utiliser pour un jeu, une visualisation 3D de données ou une vidéo.
metadata:
  domain: design
  version: "1.0"
---

# Un shader dans un produit

Un shader dans une interface est un invité. Il partage la carte graphique avec le défilement, la saisie et la batterie de quelqu'un. Il reste s'il dit quelque chose, et s'il sait se taire.

## Quand l'activer

- Ajout d'un fond animé, d'un indicateur d'activité, d'une révélation d'image, d'une bordure lumineuse.
- « Le ventilateur se lance », « le défilement saccade », « l'écran devient noir après plusieurs navigations ».
- Relecture d'un composant qui appelle `getContext` ou `requestAnimationFrame`.

## Quand ne pas l'activer

- Jeu, éditeur 3D, visualisation où la scène **est** le produit : le budget et les priorités sont inverses.
- L'effet se fait en CSS (`mask`, `conic-gradient()`, `backdrop-filter: blur()`) : le faire en CSS.

## Procédure

### 1. Écrire ce que l'effet dit

Compléter : « Quand ___ change, l'effet montre ___. » Pour un agent : « quand il passe de l'attente à l'action, la forme se resserre ».

- Phrase impossible à compléter : c'est un décor. **Un seul par produit**, immobile au repos ; sinon l'abandonner.
- Un texte dit la même chose en plus petit : garder le texte **et** l'effet. L'effet seul n'est jamais accessible.

### 2. Choisir l'outil le moins cher

| Besoin | Outil |
|---|---|
| Trait, halo, masque, dégradé qui tourne | CSS |
| Moins de 2 000 éléments, texte, formes nettes | Canvas 2D |
| Calcul par pixel : bruit, distorsion, champ | WebGL 2, un triangle plein écran |
| Simulation, calcul général, et parc maîtrisé | WebGPU, avec repli |

Une bibliothèque 3D pour un seul plan plein écran coûte plus de 100 ko pour remplacer 60 lignes.

### 3. Fixer le budget avant d'écrire

- **2 ms par image** sur la machine la plus faible visée, pas sur la sienne.
- Densité plafonnée à 2 ; 1,5 au-delà de 800 000 pixels affichés.
- Bruit : quatre octaves au plus. Boucles bornées par une constante.
- `highp` seulement pour les coordonnées et le temps ; ramener le temps dans une période, sinon le motif se dégrade après quelques minutes sur mobile.

### 4. Appliquer le contrat de cycle de vie

1. Aucune image demandée si rien ne bouge. Un effet au repos coûte zéro.
2. `IntersectionObserver` : arrêt hors de l'écran. `visibilitychange` : arrêt dans un onglet caché.
3. Au retour, reprendre sans rattraper le temps écoulé.
4. `ResizeObserver` pour la taille ; jamais de lecture de mise en page dans la boucle.
5. `webglcontextlost` : `preventDefault`, repli statique, reconstruction à `webglcontextrestored`.
6. Au démontage : annuler l'image, débrancher les observateurs, supprimer programme et tampons, puis `WEBGL_lose_context`. Un navigateur garde environ 16 contextes ; au-delà, il détruit le plus ancien, ailleurs dans la page.

### 5. Prévoir trois replis

- **Mouvement réduit :** une image fixe composée, pas la première image de l'animation.
- **WebGL absent ou shader refusé :** fond CSS dans les mêmes tons. Lire `COMPILE_STATUS`.
- **Rendu côté serveur :** le même fond, pour éviter un trou à l'affichage.

### 6. Prouver

- Monter et démonter 20 fois : contextes vivants 0, écouteurs revenus au nombre de départ.
- Hors écran et au repos : 0 image demandée en une seconde.
- Téléphone moyen, 5 minutes : cadence stable, appareil tiède.
- Texte posé sur l'effet : contraste mesuré sur **l'image la plus défavorable**.

Sans appareil réel, écrire « performance GPU non mesurée ». Un navigateur sans interface rend sur le processeur : ses chiffres ne valent rien ici.

### 7. Rendre

La phrase de l'étape 1, l'outil et sa raison, le budget, les replis, les mesures faites **et** celles qui manquent.

## Exemples

### Réussi : indicateur d'agent

> « Quand l'agent passe d'écouter à agir, les courbes de niveau se resserrent. » WebGL 2, un triangle, 48 px affichés, densité 2 : 9 216 pixels. État écrit à côté en texte. Mouvement réduit : une forme fixe par état, encore distincte.
> 20 montages, 0 contexte restant. GPU mobile : non mesuré.

L'effet porte un état, coûte peu parce qu'il est petit, et le manque est avoué.

### Réussi : effet refusé

> Demande : particules derrière le tableau de facturation. Phrase impossible à compléter, et le contraste du texte passe de 7:1 à 3,1:1 quand une particule claire passe derrière. **Refusé.** Proposé à la place : la ligne payée se fond en 200 ms.

Dire non avec une mesure, et proposer ce qui répond au besoin.

### Contre-exemple : le fond vivant

> Une `ShaderMaterial` dans une scène 3D complète, en plein écran, `setPixelRatio(window.devicePixelRatio)`, boucle permanente, aucun démontage. « Pour donner vie à la page d'accueil. »

Sur un écran de densité 3, neuf fois plus de pixels qu'à densité 1. La boucle tourne derrière un onglet caché, chaque navigation laisse un contexte, et « donner vie » ne complète pas la phrase.

## Limites et modes d'échec

- Les budgets sont des points de départ. Une page qui défile en 120 Hz n'a que 8 ms par image pour tout.
- `WEBGL_lose_context` libère vite mais rend le canvas inutilisable : en créer un neuf à chaque montage, notamment avec le double montage de React en développement.
- Certains pilotes acceptent un shader et rendent faux (précision, boucles). Garder un repli que l'on peut forcer à distance.
- Risque d'excès : refuser tout effet. Une scène forte et sobre peut être la signature du produit.
