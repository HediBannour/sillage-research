---
name: manim-system-diagram
description: Écrit une scène Manim (Python) pour animer une courbe, une file d'attente, un seuil ou un raisonnement chiffré, avec des valeurs calculées dans le script, une police nommée et un rendu vérifié image par image. Utiliser quand on veut montrer une panne, une montée en charge, un seuil ou une comparaison en vidéo. Ne pas utiliser pour montrer du code qui change ou le trajet d'une requête avec une voix (voir motion-canvas-explainer), pour un schéma interactif ou une vidéo de marque.
metadata:
  domain: video-motion
  version: "1.0"
---

# Schéma animé avec Manim

Manim est né pour les mathématiques. Sa force sert aussi un produit : ce qui est à l'écran est **calculé**, donc juste, et se refait en une commande quand le chiffre change.

## Quand l'activer

- « Montre ce qui se passe quand un service tombe », « à partir de quand sature-t-on ? ».
- Un raisonnement chiffré à présenter en moins d'une minute.

## Quand ne pas l'activer

- Rien n'est calculé : du code qui change, des blocs reliés, une voix à suivre. Voir `motion-canvas-explainer`.
- Le lecteur doit manipuler le schéma : une page web convient mieux.
- Python, Cairo et Pango ne peuvent pas être installés sur la machine de rendu.

## Procédure

### 1. Écrire l'affirmation et son calcul

« La demande dépasse la capacité en juin. » Puis la fonction ou les données qui le prouvent. Le script **calcule** le point de croisement ; il ne le place pas à l'œil. Si les données manquent, écrire « exemple » dans l'image.

### 2. Vérifier l'installation avant la scène

```bash
manim checkhealth
manim -ql --format=png -s scene.py NomDeScene   # dernière image seulement
```

Sous Linux, `pycairo` et `manimpango` se compilent : prévoir les paquets système Cairo et Pango.

### 3. Construire avec des fonctions, pas des copies

Une fonction `service(nom)` rend une boîte et son nom. Placer par relation (`next_to`, `arrange`, `align_to`), pas par coordonnées. Le schéma survit à l'ajout d'un cinquième service.

### 4. Fixer l'apparence une fois

```python
config.background_color = "#050505"
Text.set_default(font="Noto Sans")
INK, QUIET, SIGNAL = "#F5F5F7", "#8E8E93", "#FFB14A"
```

Nommer la police : sinon, le rendu change d'une machine à l'autre. Une couleur de signal, pour une seule chose.

### 5. Animer le raisonnement

| Idée | Geste |
|---|---|
| Un état devient un autre | `ReplacementTransform(a, b)` |
| On suit une valeur | `ValueTracker` et `always_redraw` |
| Quelque chose circule | Un point avec `MoveAlongPath` |
| Quelque chose tombe | Opacité réduite, puis une croix. Pas d'explosion |

`run_time` de 0,4 à 1,2 s. Finir chaque idée par `self.wait(0.8)` : c'est là que l'on comprend.

### 6. Regarder les images

Rendre en `-ql`, extraire une image par seconde, les lire **toutes**. Chercher : texte coupé, étiquettes superposées, formule en police de secours, flèche qui traverse une boîte. Puis `-qh`.

### 7. Rendre

Le script, la commande exacte, la durée, la source des chiffres, ce qui a été vérifié sur les images.

## Exemples

### Réussi : une panne et son contournement

> Quatre boîtes : boutique, paiement A, paiement B, banque. Un point suit A. A s'éteint et reçoit une croix. Le point repart par B. Légende : « A ne répond plus : B prend le relais. »

Une seule chose change à la fois, et le chemin alternatif était visible dès le début.

### Réussi : un seuil calculé

> `demand(month)` est une fonction du script. Le croisement avec 640 est trouvé par recherche, puis marqué. La légende reprend le mois calculé.

Changer 640 en 800 déplace le point et la phrase ensemble.

### Contre-exemple : un schéma fait main

> Vingt objets placés par coordonnées, la police par défaut, un croisement posé « à peu près là », et l'annonce « +300 % » sans données.

Le premier changement casse tout, et l'image affirme ce que personne n'a calculé.

## Limites et modes d'échec

- Le premier rendu est long, les suivants réutilisent un cache. Un résultat étrange après une modification : relancer avec `--disable_caching`.
- `MathTex` demande une installation LaTeX. Pour un symbole ou deux, `Text` suffit.
- Deux projets portent ce nom. Les scripts d'ici visent l'édition Community ; ceux de `3b1b/manim` ne sont pas compatibles.
