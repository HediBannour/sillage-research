---
name: video-scene-plan
description: Transforme un message en plan de vidéo minuté, scène par scène, avant d'écrire une ligne de code ou d'enregistrer. Compte les mots, attribue des secondes, choisit ce que l'écran prouve pendant que la voix parle, et désigne l'outil de rendu. Utiliser quand on demande une vidéo produit, une annonce, un film explicatif ou un storyboard. Ne pas utiliser pour animer une interface ni pour monter des images déjà tournées.
metadata:
  domain: video-motion
  version: "1.0"
---

# Plan de vidéo minuté

Une vidéo ratée l'est presque toujours avant le rendu : trop de messages, trop de mots par seconde, une image qui répète la voix. Le plan règle ces trois points quand ils ne coûtent encore rien.

## Quand l'activer

- « Fais-moi une vidéo pour… », une annonce de version, un film de page d'accueil.
- Un script existe, mais personne n'a compté sa durée.

## Quand ne pas l'activer

- Le message tient dans une image fixe ou une phrase : le dire, et s'arrêter là.
- Les images sont tournées et il reste à couper : c'est du montage.
- Il s'agit d'une transition dans une application : voir `motion-tool-choice`.

## Procédure

### 1. Écrire la phrase qui doit rester

Une seule, dite comme une personne la répéterait à un collègue. Si deux phrases sont nécessaires, il y a deux vidéos.

### 2. Fixer le lieu, donc la forme

| Où elle sera vue | Durée utile | Conséquence |
|---|---|---|
| Fil social, sans le son | 6 à 20 s | Sous-titres, format vertical ou carré, sens clair dès la première seconde |
| Haut d'une page | 10 à 40 s | Boucle ou lecture au clic, aucun texte minuscule |
| Documentation | 30 à 120 s | Un seul geste montré en entier |
| Présentation en direct | 20 à 60 s | Pas de voix : la personne parle par-dessus |

### 3. Compter les mots

Une voix claire dit **2,3 à 2,7 mots par seconde** en français. Une phrase à lire à l'écran demande environ une seconde pour trois mots, plus une demi-seconde. Un script de 150 mots ne tiendra jamais en 30 secondes : couper des idées, pas des mots de liaison.

### 4. Découper en scènes

Une scène, un changement de compréhension. Pour chacune, remplir la ligne entière :

| N° | Début, durée | Ce que l'on comprend | Ce que l'on voit | Voix ou texte |
|---|---|---|---|---|

Trois à six scènes pour trente secondes. Ajouter **une seconde d'arrêt** après chaque information que l'on doit retenir.

### 5. Faire travailler l'image

L'image **prouve**, la voix **nomme**. Si l'écran affiche la phrase prononcée, l'un des deux est de trop, sauf pour les sous-titres. Un chiffre se montre à l'échelle ; une rapidité se montre en temps réel, jamais accélérée sans le dire.

### 6. Vérifier la matière

Lister ce qui manque : capture, chiffre et sa source, logo, autorisation, voix. **Aucun client, chiffre ou écran inventé.** Un exemple fictif est annoncé comme tel dans l'image.

### 7. Choisir le rendu

- Série tirée de données, ou intégration continue : `remotion-composition` (licence à vérifier).
- Code ou système expliqué avec une voix : `motion-canvas-explainer`.
- Courbe, raisonnement, architecture : `manim-system-diagram`.
- Produit réel à l'écran : `product-demo-capture`.

### 8. Rendre

La phrase à retenir, le tableau des scènes avec le total des secondes, la liste de ce qui manque, l'outil et la raison du choix.

## Exemples

### Réussi : une annonce sans le son

> Phrase : « Vos exports gardent enfin les filtres. » Lieu : fil social, 12 s.
> 1. 0 s, 3 s. *J'ai filtré.* Un tableau passe de 4 000 à 38 lignes.
> 2. 3 s, 4 s. *L'export était faux.* Le fichier ouvert montre 4 000 lignes. Texte : « Avant ».
> 3. 7 s, 4 s. *Il est juste.* Le même geste donne 38 lignes. Arrêt d'une seconde sur le nombre.
> 4. 11 s, 1 s. Nom et version.

Le même nombre revient et prouve le changement, sans adjectif.

### Réussi : refuser le script trop long

> Demande : 210 mots pour 30 secondes. Calcul : 210 / 2,5 = 84 s. Proposition : garder l'idée 2, qui est la seule nouveauté ; les idées 1 et 3 deviennent deux légendes sous la vidéo.

Le calcul évite une dispute sur le goût.

### Contre-exemple : le film qui ne dit rien

> Scène 1 : logo qui tourne. Scène 2 : « Une solution innovante ». Scène 3 : une équipe sourit. Scène 4 : « Essayez maintenant ».

Rien n'est compris de plus à la fin de chaque scène. On ne peut ni vérifier ni retenir.

## Limites et modes d'échec

- Les durées par lieu sont des ordres de grandeur. Si vous avez vos propres courbes de rétention, elles priment.
- Le débit varie selon la langue et la voix. Une lecture chronométrée vaut mieux que le calcul.
- Un bon plan ne sauve pas une offre floue : si la phrase de l'étape 1 ne vient pas, reprendre `positioning-by-alternatives`.
