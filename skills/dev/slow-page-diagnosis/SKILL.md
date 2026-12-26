---
name: slow-page-diagnosis
description: Trouve pourquoi une page paraît lente en séparant réseau, serveur, script et affichage, à partir de mesures de terrain puis d'une trace, et corrige la première cause avant de mesurer à nouveau. Utiliser quand une page est lente, quand le LCP, l'INP ou le CLS sont mauvais, ou quand un score baisse après une livraison. Ne pas utiliser pour un service sans interface, ni pour optimiser du code que personne n'a mesuré.
metadata:
  domain: dev
  version: "1.0"
---

# Pourquoi cette page est lente

« La page est lente » cache quatre problèmes différents, avec quatre remèdes. Compresser les images d'une page dont le serveur répond en deux secondes ne change rien.

## Quand l'activer

- Plainte de lenteur, mauvais score, baisse après une livraison.

## Quand ne pas l'activer

- Une requête d'arrière-plan est lente et aucun écran n'attend.
- La page est déjà sous les seuils pour les personnes réelles : ne pas optimiser pour le plaisir.

## Procédure

### 1. Demander à qui et quand

Quel appareil, quel réseau, quelle page, première visite ou retour ? Prendre les **mesures de terrain** au 75e centile, séparées entre mobile et ordinateur. Un score de laboratoire ne dit pas ce que vivent les gens.

| Mesure | Bon | À corriger | Ce qu'elle ressent |
|---|---|---|---|
| LCP | 2,5 s au plus | plus de 4 s | « Ça s'affiche ? » |
| INP | 200 ms au plus | plus de 500 ms | « Ça répond ? » |
| CLS | 0,1 au plus | plus de 0,25 | « Ça saute ! » |

### 2. Reproduire comme eux

Téléphone moyen, ou processeur ralenti quatre fois et réseau 4G lent. Cache vide. Trois passages, garder le médian.

### 3. Découper le LCP

1. **Réponse du serveur** : plus de 800 ms, chercher là d'abord.
2. **Découverte** : la ressource principale est-elle citée dans le HTML, ou trouvée après un script ?
3. **Téléchargement** : trop lourde, ou en concurrence avec dix autres ?
4. **Affichage** : bloqué par un style, une police ou un script ?

Un seul de ces quatre temps domine presque toujours. **Travailler celui-là.**

### 4. Traiter l'INP par la trace

Enregistrer le geste lent. Chercher la tâche de plus de 50 ms : quel fichier, quelle fonction ? Remèdes, dans l'ordre : faire moins, le faire plus tard, le couper en morceaux, le sortir du fil principal.

### 5. Traiter le CLS par la réserve

Dimensions sur les images et cadres, place gardée pour ce qui arrive tard, police de repli aux mêmes proportions. Ne jamais insérer au-dessus de ce que l'on lit.

### 6. Corriger une chose, mesurer

Une modification, trois passages, avant et après. Aucun gain : **retirer** la modification. Une optimisation sans effet est de la complexité offerte.

### 7. Empêcher le retour

Un budget dans l'intégration continue : poids du script, taille de l'image principale. Un seuil qui échoue, pas un avertissement que personne ne lit.

### 8. Rendre

La mesure de départ avec ses conditions, le temps dominant et sa preuve, la correction, la mesure d'arrivée dans les mêmes conditions, le budget posé.

## Exemples

### Réussi : ce n'était pas l'image

> LCP mobile à 4,8 s. Découpage : serveur 0,3 s, découverte **3,1 s**, téléchargement 0,9 s, affichage 0,5 s. L'image était insérée par un script. Placée dans le HTML avec une priorité haute : 2,0 s.

Compresser l'image aurait gagné trois dixièmes.

### Réussi : une frappe lente

> INP de 640 ms dans un champ de recherche. Trace : le filtrage de 8 000 lignes à chaque lettre. Affichage limité aux lignes visibles : 90 ms. Aucun changement de cadre de travail.

### Contre-exemple : la liste magique

> « Activez la compression, minifiez, ajoutez un CDN, passez au rendu serveur, mettez tout en `lazy`. »

Aucune mesure. Le chargement différé de l'image principale l'a même ralentie.

## Limites et modes d'échec

- Les données de terrain couvrent souvent 28 jours : une correction d'hier n'y est pas encore.
- Une extension ou un antivirus fausse une mesure locale : profil vierge.
- Les seuils viennent de la documentation publique des Core Web Vitals et peuvent évoluer.
