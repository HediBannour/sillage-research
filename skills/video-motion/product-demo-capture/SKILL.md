---
name: product-demo-capture
description: Prépare et coupe une démonstration filmée d'un vrai produit, avec un compte de démonstration propre, un seul parcours, des clics visibles et des attentes honnêtes. Utiliser pour un enregistrement d'écran, une vidéo de page d'accueil montrant l'interface, ou une démo à envoyer avant un rendez-vous. Ne pas utiliser pour une animation dessinée, ni pour une démonstration en direct devant un client.
metadata:
  domain: video-motion
  version: "1.0"
---

# Démonstration filmée

Le produit qui marche est la meilleure preuve. Encore faut-il voir où l'on clique, ne pas lire les données d'un vrai client, et ne pas faire croire à une vitesse qui n'existe pas.

## Quand l'activer

- Enregistrement d'écran pour un site, une fiche d'extension, un message commercial.
- Une capture existe, mais elle dure quatre minutes.

## Quand ne pas l'activer

- La fonction n'est pas livrée : une maquette annoncée comme telle, pas une démo.
- Le parcours change encore chaque semaine : attendre, ou filmer un seul geste.

## Procédure

### 1. Choisir une promesse et la vérifier

« Une facture part en trois gestes. » Compter les gestes réels **avant** de filmer. Si le compte est faux, c'est la phrase qu'on change.

### 2. Préparer un compte fictif crédible

- Des noms inventés qui ne désignent personne, des montants plausibles, des accents.
- **Aucun écran de client réel**, même flouté : un flou se devine ou s'oublie sur une image.
- Rien d'autre : ni notification, ni onglet, ni favori, ni adresse personnelle, ni clé d'accès.

### 3. Cadrer

| Réglage | Valeur |
|---|---|
| Fenêtre | 1280 par 720, capturée au double |
| Zoom du navigateur | 125 à 150 % : le texte se lit sur un téléphone |
| Curseur | Un peu agrandi, lent, arrêté 0,3 s avant chaque clic |
| Texte saisi | Court, prêt à coller si plus de dix caractères |

### 4. Automatiser si l'on refilmera

Un script de navigateur (Playwright, par exemple) rejoue le même parcours à chaque version. Il attend un **état de la page**, pas une durée. La démo devient reproductible, et casse quand le parcours change : c'est utile à savoir.

### 5. Filmer en une prise par étape

Une demi-seconde immobile au début et à la fin de chaque étape : c'est la marge de coupe.

### 6. Couper

Garder : l'état de départ, le geste, le résultat. Retirer : la connexion, les hésitations, les menus traversés. **Une attente coupée se signale** (« 8 secondes plus tard ») ; une attente courte reste. Zoomer sur la zone utile, une seule fois par étape.

### 7. Finir sur le résultat

La dernière image reste deux secondes et montre ce que la personne obtient. Pas le logo.

### 8. Rendre

La promesse vérifiée, la liste des étapes avec leur durée, les données fictives employées, les coupes signalées, le poids du fichier.

## Exemples

### Réussi : trois gestes, comptés

> Promesse : « Une relance prête en trois gestes. » Départ : une facture en retard de 12 jours. Gestes : ouvrir, choisir le ton, valider. Fin : le message rédigé, avec la date. 14 secondes, aucune coupe.

Tout est visible, donc vérifiable.

### Réussi : une attente dite

> L'import dure 40 secondes. La vidéo montre le début, coupe, affiche « 40 s plus tard », puis le résultat.

Le client qui essaiera ne se sentira pas trompé.

### Contre-exemple : la visite guidée

> Quatre minutes, connexion comprise. Le curseur tourne autour de chaque menu. On aperçoit la liste des vrais clients et une notification personnelle.

Trop long, sans promesse, et une fuite de données en prime.

## Limites et modes d'échec

- Une démo vieillit à chaque changement d'interface. Noter sa version et sa date dans le nom du fichier.
- Un parcours sans erreur cache la moitié du produit. Si l'erreur est fréquente, montrer comment on en sort.
- Sans texte à l'écran ni sous-titres, elle est inutilisable sans le son.
