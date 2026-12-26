# Liste d'auto-rejet

À passer à la fin de chaque lot. Une réponse « oui » dans la partie 1 bloque la livraison. Le but n'est pas d'interdire un style, mais de refuser ce qui a été posé **sans choix**.

## 1. Rejet immédiat

**Couleur**
- [ ] Dégradé violet, bleu ou rose sans rapport avec le sujet.
- [ ] Halo coloré ou lueur autour d'un élément qui n'émet rien.
- [ ] Couleur dans l'interface elle-même. Boutons, sélection et focus sont en noir, gris et blanc ; la couleur vient de l'effet, des données ou d'un état.
- [ ] Effet lumineux dont la teinte ne correspond à rien : ici, elle suit une température, de la braise à la glace.
- [ ] Vert, orange ou rouge d'état employé pour décorer ou pour distinguer deux séries.
- [ ] Texte teinté de la couleur de sa série de données.

**Structure**
- [ ] Trois cartes identiques en rangée : icône, titre, deux lignes.
- [ ] Même rayon et même ombre sur tout, du bouton au panneau.
- [ ] Carte dans une carte dans une carte.
- [ ] Bordure **et** ombre **et** fond teinté sur le même élément : un seul suffit.
- [ ] Barre colorée sur un seul côté d'un bloc, en guise de mise en valeur.
- [ ] Chiffre géant suivi d'un petit libellé, en tête de page, quand une phrase dit la même chose.
- [ ] Section qui n'existe que pour remplir (logos, chiffres ronds, témoignages inventés).

**Texte**
- [ ] Lorem ipsum, « Item 1 », « John Doe », « Acme ».
- [ ] Surtitre en capitales au-dessus de chaque titre. Les capitales en chasse fixe sont réservées aux données techniques : une étiquette, un nom de colonne, un raccourci.
- [ ] Mot isolé en italique ou en couleur dans un titre.
- [ ] Flèche ajoutée au bout de chaque lien ou bouton.
- [ ] Verbes creux : *révolutionner, libérer, booster, sublimer, fluide, puissant*.
- [ ] Chiffre sans source, ou donnée d'exemple non signalée comme telle.

**Mouvement**
- [ ] Apparition en montée au défilement.
- [ ] Carte qui se soulève au survol sans être cliquable.
- [ ] Boucle permanente alors que rien ne travaille.
- [ ] `transition: all`.
- [ ] Courbe qui démarre lentement (`ease-in`) sur une réponse ou une sortie.
- [ ] Animation au premier affichage d'une sélection que personne n'a changée.
- [ ] Ouverture animée d'une commande appelée au clavier.

**Composant**
- [ ] État vide, chargement ou erreur absent.
- [ ] Focus clavier invisible ou supprimé.
- [ ] Information portée par la couleur seule.
- [ ] Composant qui élargit une page de 320 px.
- [ ] Valeur retournée dans une page de droite à gauche (`87+`, `18 / 5`) : isoler nombres, durées et noms dans `<bdi>`.
- [ ] Animation d'un tracé à l'intérieur d'un SVG quand le SVG entier peut tourner : la page est recalculée à chaque image.
- [ ] Bouton « Copier » dont la seconde confirmation est coupée par la première.
- [ ] Cible tactile sous 24 px (44 px pour l'action principale sur mobile).

## 2. Densité et contraste (mesurés)

| Mesure | Seuil |
|---|---|
| Texte courant et secondaire sur son fond | ≥ 4,5:1 |
| Texte ≥ 24 px, contour de contrôle, icône porteuse de sens | ≥ 3:1 |
| Anneau de focus sur le fond voisin | ≥ 3:1 |
| Longueur de ligne | 45 à 80 caractères |
| Tailles de texte différentes dans un même panneau | 3 au plus |
| Graisses différentes dans un même panneau | 2 au plus |
| Plus petit texte | 11,5 px, réservé aux étiquettes techniques ; 13 px ailleurs |

`node scripts/check-tokens.mjs` calcule les contrastes, en clair et en sombre.

## 3. Trois tests de goût

1. **L'échange.** Remplacer le nom du produit par celui d'un concurrent. Si rien ne sonne faux, l'écran ne dit rien.
2. **Le retrait.** Enlever un ornement. Si l'écran est aussi clair, il ne revient pas. À faire au moins une fois par lot.
3. **Les trois secondes.** Flouter l'écran : une seule chose doit rester dominante, et c'est la bonne.

## 4. Trace écrite

Chaque lot laisse trois lignes dans `docs/DECISIONS.md` :
- ce qui fait encore générique ;
- ce qui a été retiré ;
- ce qui a été vérifié (contraste, clavier, états).
