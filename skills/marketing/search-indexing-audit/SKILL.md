---
name: search-indexing-audit
description: Trouve pourquoi une page n'apparaît pas dans un moteur de recherche, en ouvrant cinq portes dans l'ordre (trouvée, lue, autorisée, choisie, gardée) et en s'arrêtant à la première fermée, puis groupe les pages par cause au lieu de les traiter une à une. Utiliser quand des pages ont disparu de Google, ne sont pas indexées, sont vues comme des doublons, après une refonte ou un changement d'adresse, ou pour vérifier robots.txt, noindex, adresse canonique, plan du site et versions par pays. Ne pas utiliser quand la page apparaît déjà mais trop bas (voir search-intent-brief), ni pour fabriquer des pages en série.
metadata:
  domain: marketing
  version: "1.0"
---

# Pourquoi cette page n'apparaît pas

Avant d'être bien placée, une page doit passer cinq portes. Tant que l'une est fermée, réécrire le texte ne sert à rien. On les ouvre dans l'ordre, et l'on s'arrête à la première qui résiste.

## Quand l'activer

- « On a disparu de Google », « la page n'est pas indexée ».
- Après une refonte, un changement de domaine, une nouvelle langue.
- Un rapport de la Search Console plein de lignes grises que personne n'explique.

## Quand ne pas l'activer

- La page apparaît, mais trop bas : `search-intent-brief`.
- Elle est lente : `slow-page-diagnosis`.
- Elle est lue et ne convainc pas : `landing-proof-page`.
- On veut forcer des centaines de pages presque identiques à entrer : la porte fermée est la cinquième, et elle a raison.

## Procédure

### 1. Partir de l'état réel, pas d'une impression

Dans la Search Console : le rapport « Pages », puis « Inspection de l'URL » sur trois adresses par groupe. Noter **le libellé exact**. Sans cet accès, le demander : le nombre affiché par une recherche `site:` est une estimation. Écrire aussi **depuis quand**, et ce qui a changé ce jour-là.

### 2. Grouper par modèle de page

Mille adresses font rarement plus de cinq causes. Fiches, catégories, filtres, articles, versions par pays : **un groupe, trois exemples, une cause**.

### 3. Passer les cinq portes

| Porte | La question | Libellés de la Search Console | Remède |
|---|---|---|---|
| **1. Trouvée** | Un lien ou le plan du site y mène-t-il ? | « Détectée, actuellement non indexée », ou inconnue | Des liens depuis des pages lues ; un plan du site juste |
| **2. Lue** | Le robot reçoit-il la page ? | « URL bloquée par le fichier robots.txt », « Introuvable (404) », erreur de serveur | Retirer la règle ; rétablir la page ou la rediriger |
| **3. Autorisée** | La page demande-t-elle à ne pas apparaître ? | « URL marquée "noindex" » | Retirer la balise **ou** l'en-tête `X-Robots-Tag` |
| **4. Choisie** | Est-ce cette adresse que l'on veut montrer ? | « Autre page avec balise canonique correcte », « Google a choisi une autre URL canonique », « Page avec redirection » | Une seule adresse, désignée partout de la même façon |
| **5. Gardée** | Apporte-t-elle quelque chose que les autres n'ont pas ? | « Explorée, actuellement non indexée », « Erreur "soft 404" » | Fusionner, enrichir, ou accepter |

Pour les portes 2 à 4, lancer `scripts/page-signals.mjs <adresse>` : il suit les redirections et lit `robots.txt`, l'en-tête, la balise et l'adresse canonique. Il voit ce que reçoit un visiteur, sans JavaScript, **pas** ce que Google a décidé.

### 4. Ne pas confondre les outils

- `robots.txt` empêche de **lire**. Il ne retire pas des résultats : une adresse interdite peut y rester, sans description.
- `noindex` empêche d'**apparaître**, à condition d'être lu. Il faut donc que `robots.txt` laisse passer.
- L'adresse canonique est un **avis**, la redirection permanente un avis fort, le plan du site un avis faible. S'ils se contredisent, Google tranche seul.
- Une page supprimée répond 404 ou 410. La rediriger vers l'accueil la fait compter comme une erreur déguisée.

### 5. Décider pour chaque groupe

**Garder, fusionner, cacher ou supprimer.** Panier, recherche interne, combinaisons de filtres n'ont rien à faire dans l'index : les compter comme « non indexées » est normal. Le but n'est pas zéro ligne grise, c'est zéro page utile absente.

### 6. Accorder tous les signaux

Pour une page gardée, une seule adresse partout : liens internes, canonique absolue vers elle-même, plan du site, redirections page à page depuis les anciennes. Plan du site : 50 000 adresses ou 50 Mo au plus par fichier, uniquement des pages que l'on veut montrer, `lastmod` seulement s'il est vrai ; `priority` et `changefreq` sont ignorés. Versions par pays ou par langue : chacune se désigne elle-même comme canonique, et **toutes** se citent entre elles avec `hreflang`, elle-même comprise.

### 7. Réparer, puis attendre avec un chiffre

Une cause à la fois, la porte la plus basse d'abord. Demander l'indexation de quelques pages témoins ; pour le reste, le plan du site. Compter en jours pour les premières, en semaines pour l'ensemble. Noter le nombre de pages indexées et de clics **avant**, puis chaque semaine.

### 8. Rendre

Un tableau *groupe, nombre, porte fermée, preuve, décision, qui, quand*, les trois adresses témoins, ce que l'on n'a pas pu voir, et ce qu'il ne faut **pas** faire.

## Exemples

### Réussi : interdit et caché à la fois

> L'ancien espace des adhérents sort encore dans les résultats, sans description. Il porte pourtant `noindex`.
> `robots.txt` interdit `/adherents/` : le robot n'entre pas, donc il ne lit jamais la consigne.
> On retire l'interdiction, on garde `noindex`. Quand tout a disparu, un mot de passe fait mieux que les deux.

Deux protections s'annulaient.

### Réussi : les bonnes pages noyées

> 340 modèles de chaussures, 61 000 adresses connues de Google : couleur, taille et tri fabriquent chacun la leur. 120 vrais modèles sont « Détectés, non indexés ».
> Porte 1. Les filtres ne sont plus des liens. Seuls la pointure et l'usage gardent une page, parce que des gens les cherchent.

Rien n'a été réécrit. On a arrêté d'envoyer le robot dans des couloirs.

### Contre-exemple : écrire avant de regarder

> « Vos pages ne remontent pas : il faut plus de contenu, des mots-clés et des liens. Devis pour 200 articles. »

Aucune adresse inspectée, aucune porte nommée. Si la deuxième est fermée, les 200 articles le seront aussi.

## Limites et modes d'échec

- L'indexation n'est jamais due, même quand tout est ouvert. Le dire avant de promettre.
- Le script ne lance pas JavaScript : un `noindex` ou une canonique ajoutés par le site dans le navigateur lui échappent. L'inspection d'URL les montre.
- Un pare-feu peut répondre autrement à Google qu'à vous. Seule l'inspection le dit.
- Changer cinq choses le même jour empêche de savoir laquelle a servi.
- Les autres moteurs ont leurs propres outils et leurs propres règles.
