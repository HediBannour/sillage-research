# Grammaire de mouvement

Un mouvement répond à une question que l'utilisateur se pose : *d'où vient ce panneau ? mon clic a-t-il compté ? qu'est-ce qui a changé ?* S'il ne répond à aucune question, il est retiré.

## 1. Cinq rôles, pas un de plus

| Rôle | Question à laquelle il répond | Durée | Courbe | Distance |
|---|---|---|---|---|
| **Réponse** (appui, survol) | Mon geste est-il reçu ? | `--sr-dur-tap` à `--sr-dur-quick` | `--sr-ease-enter` | échelle `--sr-press`, jamais plus de 3 % |
| **Entrée** (menu, message, ligne) | D'où ça vient ? | `--sr-dur-base` | `--sr-ease-enter` | `--sr-shift-1` ou `--sr-shift-2`, depuis le déclencheur |
| **Sortie** | Où est-ce parti ? | `--sr-dur-quick` | `--sr-ease-exit` | moitié de l'entrée |
| **Déplacement** (indicateur, tri, réordonnancement) | Est-ce le même objet ? | `--sr-dur-base` | `--sr-ease-move` ou `--sr-ease-settle` | la distance réelle entre les deux positions |
| **Scène** (révélation, changement de vue) | Qu'est-ce qui vient de changer d'état ? | `--sr-dur-scene` | `--sr-ease-move` | une seule par écran |

## 2. Règles

1. **La sortie est plus courte que l'entrée** (environ 65 %) et elle part tout de suite. On a déjà décidé de partir : une courbe qui démarre lentement (`ease-in`) retarde l'instant même que l'on regarde.
2. **L'origine est exacte.** Un menu s'ouvre depuis son bouton (`transform-origin`), un panneau depuis son bord. Jamais depuis le centre de l'écran par défaut.
3. **On n'anime que `transform`, `opacity`, `clip-path`, `filter`** et, pour une hauteur, `grid-template-rows`. Jamais `top`, `left`, `width`, `height`, `margin`, et jamais `transition: all`.
4. **Tout est interruptible.** Une transition CSS repart de sa position courante ; une animation à images clés non. Images clés : uniquement pour ce qui joue une fois et ne s'inverse pas (secousse d'erreur) ou ce qui boucle (activité).
5. **Pas d'entrée décorative au défilement.** Un titre est là quand on arrive, il ne « monte » pas.
6. **Pas de cascade sur du contenu à lire.** Un décalage entre éléments est permis s'il montre un ordre réel (étapes d'un agent), plafonné à 5 éléments et 40 ms chacun.
7. **Une boucle = un travail en cours.** Rien ne tourne quand rien ne travaille. Un repos est immobile.
8. **Au clavier, instantané.** Une palette de commandes ouverte par raccourci n'attend pas son animation pour accepter la frappe.

## 3. Inertie

`--sr-ease-settle` est un ressort sous-amorti (ζ = 0,78) échantillonné en `linear()`, avec 2 % de dépassement. Réservé aux objets que l'utilisateur a **poussés** (glisser, curseur segmenté). Un menu, un message d'erreur ou un texte ne rebondit pas.

Pour un indicateur qui se déplace, le bord d'attaque part avant le bord de fuite : l'élément s'étire puis se rassemble. C'est ce qui évite l'effet « rectangle qui glisse ». Voir `transitions/indicator-stretch` et le composant `MorphingTabs`.

## 4. Mouvement réduit

La préférence est traitée **dans les tokens**, pas composant par composant :

- `--sr-travel` passe de `1` à `0` : toutes les distances `--sr-shift-*` et l'échelle `--sr-press` s'annulent.
- Les fondus restent, entre 80 et 120 ms : un changement d'état doit rester perceptible.
- Les ressorts deviennent linéaires.
- Les boucles s'arrêtent sur une image fixe qui porte la même information (un anneau partiel, un libellé « En cours »).

Forcer l'état pour un test : `data-motion="reduce"` sur n'importe quel conteneur. En JavaScript : `useReducedMotion()` lit la préférence système **et** cet attribut.

## 5. Canvas et shaders

Contrat appliqué par `packages/ui/lib/canvas-surface.ts`, non négociable :

- `devicePixelRatio` **plafonné à 2**. Au-delà, on paie quatre fois les pixels pour rien.
- **Pause hors viewport** (`IntersectionObserver`) et onglet masqué (`visibilitychange`).
- **Rendu à la demande** : une scène au repos n'occupe aucune image. Elle redemande une image, elle ne boucle pas par défaut.
- **Démontage complet** : boucle annulée, observateurs déconnectés, écouteurs retirés, programme, tampon et textures supprimés, contexte rendu au navigateur.
- **Résolution qui s'adapte** : quand une lenteur dure plus d'une seconde, la définition baisse, jusqu'à la moitié.
- **Repli statique** : sans WebGL2 ou en mouvement réduit, une image fixe qui dit la même chose.
- Le canvas est `aria-hidden` ; l'état est porté par du texte.

## 6. Test avant livraison

- Ralentir à 10 % dans les outils du navigateur : l'origine, le chevauchement et la fin sont-ils justes ?
- Cliquer dix fois très vite : rien ne saute, rien ne reste coincé.
- Faire la même action au clavier.
- Activer le mouvement réduit : l'information passe-t-elle encore ?
- Supprimer l'animation : si personne ne le remarque, elle n'était pas nécessaire.
