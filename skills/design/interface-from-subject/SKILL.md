---
name: interface-from-subject
description: Conçoit ou reprend une page web en partant du monde du sujet (ses objets, ses documents, son vocabulaire) pour qu'elle ne ressemble pas à une démo générée. Fixe la hiérarchie, une palette et une typographie motivées, une seule scène forte, puis passe trois tests d'élimination. Utiliser quand on demande une page, un écran ou une refonte, ou quand un résultat paraît « fait par une IA », « template », interchangeable. Ne pas utiliser pour appliquer une charte existante déjà précise, ni pour les arguments d'une page de vente (voir landing-proof-page) ou un contrôle d'accessibilité (voir accessible-journey-check).
metadata:
  domain: design
  version: "1.0"
---

# Partir du sujet, pas du modèle

Une page générique n'est pas laide : elle est **interchangeable**. On pourrait y coller le nom d'un concurrent sans rien changer d'autre. La méthode consiste à prendre les décisions visibles dans le monde du sujet, puis à éliminer ce qui survivrait à l'échange.

## Quand l'activer

- Créer une page d'accueil, une page produit, un tableau de bord, un portfolio.
- « Ça fait IA », « ça fait template », « c'est propre mais sans âme ».
- Choisir une direction visuelle quand le client n'en a pas donné.

## Quand ne pas l'activer

- Une charte précise existe : l'appliquer. La méthode ne sert alors qu'aux axes laissés libres.
- Le problème est l'usage (parcours, erreurs, délais) : une nouvelle direction visuelle le masquerait. Un formulaire abandonné : `form-completion-audit`.
- Les arguments de vente manquent ou ne sont pas prouvés : `landing-proof-page` d'abord, cette méthode ensuite pour la forme.
- Savoir si tout le monde peut s'en servir : `accessible-journey-check`.
- Une maquette jetable pour valider un flux.

## Procédure

### 1. Écrire le sujet en trois lignes

Qui arrive, dans quelle situation, pour décider quoi. Si une ligne manque, la supposer **et le dire**. « Des entreprises qui veulent gagner du temps » n'est pas un public.

### 2. Faire l'inventaire du monde

Lister dix choses concrètes que l'on voit, touche ou lit dans ce métier : documents, instruments, unités, tableaux, gestes, mots. Pour un affréteur : lettre de voiture, quai, plombs, tonnage, créneau de 6 h 40, bâche. Pas d'abstractions (« confiance », « innovation »).

En choisir **un** qui peut porter la structure de la page, pas la décorer. Un tableau des départs organise l'information ; une photo de camion l'illustre.

### 3. Décider quatre axes, chacun avec sa raison

| Axe | Décision à prendre | Raison recevable |
|---|---|---|
| Structure | Ce qui occupe le premier écran | C'est ce que le public vient vérifier |
| Couleur | Un fond, une encre, un accent réservé à une seule fonction | L'accent signale une chose précise, nommée |
| Typographie | Une ou deux familles et une échelle | Chiffres à comparer, texte long à lire, étiquettes serrées |
| Scène | Le seul moment dont on se souviendra | Il montre le produit au travail |

« Moderne », « épuré », « premium » ne sont pas des raisons. Si la raison vaut pour n'importe quel site, changer la décision.

### 4. Écrire les vrais textes avant le style

Titre : ce que la personne obtient, avec un fait du métier. Bouton : le verbe de l'action réelle. Données d'exemple : plausibles, cohérentes entre elles, signalées comme exemples si elles pourraient passer pour des résultats réels. **Ne jamais inventer** de client, de chiffre de performance, d'avis ou de logo : laisser l'emplacement hors de la page et le demander.

### 5. Construire, en écartant les réflexes

À retirer si le sujet ne les exige pas : dégradé violet-bleu ; titre centré sur fond flou avec deux boutons ; trois cartes identiques avec icône ; surtitre en capitales espacées ; mot du titre en italique ou coloré ; badge « Nouveau » en pilule ; ombres et arrondis partout les mêmes ; numéros 01, 02, 03 sur ce qui n'est pas une suite ; fond crème avec serif et terre cuite ; fond noir avec un accent acide.

### 6. Passer les trois tests

1. **Échange.** Remplacer le nom par celui d'un concurrent d'un autre secteur. Ce qui reste vrai sans rien changer est générique : le refaire ou l'enlever.
2. **Retrait.** Enlever les ornements un par un. Si personne ne comprend moins bien, ne pas remettre.
3. **Trois secondes.** Regarder le premier écran trois secondes, détourner les yeux. Dire ce que c'est, pour qui, et le geste suivant. Un seul manque : revoir la hiérarchie, pas la décoration.

Vérifier ensuite contraste, focus visible, largeur de 360 px et mouvement réduit.

### 7. Rendre

La page, puis cinq lignes : l'objet choisi, la fonction de l'accent, la scène, ce qui a été retiré au test, ce qui a été supposé.

## Exemples

### Réussi : atelier de reliure

> Objet : la fiche d'atelier, avec ses mesures au millimètre. Le premier écran **est** une fiche remplie : format, papier, couture, délai ; on change une ligne, le devis se met à jour. Encre bleu-noir sur gris papier froid ; le rouge ne sert qu'à la ligne modifiée, comme une correction d'atelier. Une seule famille, à chiffres alignés.

L'objet fait le travail de la page. Le rouge a un emploi. Aucun autre commerce ne pourrait reprendre cet écran.

### Réussi : reprise d'un tableau de bord d'astreinte

> Test d'échange : les quatre grandes tuiles chiffrées conviendraient à une boutique en ligne. Remplacées par la nuit en cours : une ligne de 20 h à 8 h, les alertes à leur heure, la personne qui a répondu. Les totaux passent dessous, en texte.
> Retiré : icônes de tuiles, deux dégradés, l'ombre des panneaux.

La critique désigne l'élément échangeable, puis le remplace par la structure du métier.

### Contre-exemple : la page interchangeable

> « Révolutionnez votre logistique grâce à l'IA. » Titre centré, « logistique » en dégradé violet, boutons « Commencer » et « En savoir plus », trois cartes Rapide, Sécurisé, Intelligent, puis « Plus de 10 000 entreprises nous font confiance ».

Le mot « logistique » est le seul lien avec le sujet. Les cartes décrivent n'importe quel logiciel, et le chiffre de confiance est inventé : ce n'est plus un défaut de goût, c'est un mensonge.

## Limites et modes d'échec

- **Pastiche.** L'objet devient un décor (faux papier froissé, fausses agrafes). Garder sa logique d'organisation, pas sa texture.
- **Originalité contre l'usage.** Un paiement, une connexion, un réglage doivent rester conventionnels. La singularité va au premier écran et aux données.
- Les réflexes de l'étape 5 sont ceux du moment et vieilliront. Le test d'échange, lui, reste valable.
- Un modèle ne voit pas sa page. Sans capture d'écran, dire que le rendu n'a pas été regardé.
