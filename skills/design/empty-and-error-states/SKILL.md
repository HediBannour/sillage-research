---
name: empty-and-error-states
description: Dresse la liste complète des états d'un écran (vide, partiel, en attente, erreur, interdit, hors ligne, trop plein) et écrit pour chacun ce que l'on voit, ce que l'on dit et ce que l'on peut faire. Utiliser quand un écran n'existe qu'avec ses données idéales, avant une livraison, ou quand le support reçoit des captures d'écrans vides. Ne pas utiliser pour refaire l'identité visuelle ni pour corriger la panne elle-même.
metadata:
  domain: design
  version: "1.0"
---

# Les états que la maquette oublie

La maquette montre douze clients aux noms courts. Le premier jour, il y en a zéro. Le lendemain, le réseau tombe. Un écran est fini quand ces jours-là sont dessinés.

## Quand l'activer

- « L'écran est prêt », avec une seule maquette remplie.
- Des messages comme « Une erreur est survenue » dans le produit.

## Quand ne pas l'activer

- La panne est en cours : la réparer, voir `incident-first-hour`.
- Les gens abandonnent un formulaire : `form-completion-audit`.
- La demande porte sur le ton général de la marque.

## Procédure

### 1. Dresser la grille

Pour chaque zone qui affiche des données :

| État | Question |
|---|---|
| Vide, première fois | Que faire pour qu'il ne soit plus vide ? |
| Vide après un filtre | Comment revenir en arrière ? |
| Attente | Que sait-on déjà ? Combien de temps ? |
| Partiel | Qu'est-ce qui manque, et le reste est-il fiable ? |
| Erreur de la personne | Quoi corriger, à quel endroit ? |
| Erreur de notre côté | Le travail est-il perdu ? Que faire maintenant ? |
| Interdit | Qui peut donner l'accès ? |
| Hors ligne | Que peut-on encore faire ? |
| Trop plein | 1, 100 et 100 000 lignes ; un nom de 80 caractères |

Une case peut être « impossible ici », avec la raison.

### 2. Distinguer deux vides

Le vide **du départ** enseigne : une phrase, un geste. Le vide **du filtre** rassure : « Aucun résultat pour *payé en mars* » et un bouton pour retirer le filtre. Les confondre fait croire que les données ont disparu.

### 3. Écrire chaque message en trois temps

1. Ce qui s'est passé, en mots de la personne.
2. Ce qui est sauf : « Votre brouillon est conservé. »
3. Ce qu'elle peut faire, en verbe sur le bouton.

Pas d'excuse mécanique, pas de code seul, pas d'humour quand quelqu'un a perdu quelque chose. Un code d'erreur est utile au support : petit, copiable, à la fin.

### 4. Ne pas mentir sur l'attente

- Sous 300 ms : rien. Un éclair de chargement fait paraître plus lent.
- De 0,3 à 2 s : un squelette **à la forme du contenu**.
- Au-delà : dire l'étape en cours. Un pourcentage seulement s'il est réel.
- Après 10 s : permettre de partir et prévenir quand c'est fini.

### 5. Placer l'erreur au bon endroit

Sous le champ s'il s'agit d'un champ. En tête de la zone si la zone a échoué. En pleine page seulement si rien d'autre n'est utilisable. Une notification qui disparaît ne porte **jamais** une erreur à corriger.

### 6. Vérifier par la provocation

Couper le réseau, répondre 500, 403 et une liste vide, ralentir à 5 secondes, coller un nom de 80 caractères. Faire une capture de chaque. Au lecteur d'écran, l'erreur doit être annoncée et le focus aller au premier champ fautif.

### 7. Rendre

La grille remplie, les textes définitifs, les captures ou la façon de provoquer chaque état, et ce qui reste sans réponse.

## Exemples

### Réussi : liste vide au départ

> **Aucune facture pour l'instant.** Importez celles de l'an dernier, ou créez la première. `Importer un fichier` `Créer une facture`

Deux chemins réels, aucun dessin de carton vide.

### Réussi : échec d'enregistrement

> **Vos modifications ne sont pas encore enregistrées.** La connexion est coupée. Elles restent sur cet appareil et partiront au retour du réseau. `Réessayer maintenant`

On sait ce qui est perdu : rien.

### Contre-exemple : l'erreur qui n'aide pas

> 😕 Oups ! Quelque chose s'est mal passé. Erreur 0x8004. `OK`

Ni cause, ni sort du travail, ni suite. Le bouton ferme la seule information.

## Limites et modes d'échec

- Tout état dessiné doit exister dans le code. Une maquette d'erreur sans déclencheur ne sera jamais vue.
- Certaines erreurs ne doivent pas être précises : une connexion refusée ne dit pas si l'adresse existe.
- Trop d'états dans un même cadre signale souvent un écran qui fait deux métiers.
