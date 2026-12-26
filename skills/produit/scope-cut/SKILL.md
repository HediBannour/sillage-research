---
name: scope-cut
description: Réduit un projet trop grand à une première version livrable, en gardant un parcours entier pour une seule personne, en remplaçant le reste par du manuel, et en écrivant ce qui est refusé et quand on y reviendra. Utiliser quand la date approche, quand la liste contient trente fonctions, ou quand une première version dure depuis six mois. Ne pas utiliser pour retirer une sécurité, une obligation légale ou l'accessibilité.
metadata:
  domain: produit
  version: "1.0"
---

# Tailler une première version

On coupe mal en retirant un peu partout : il reste six fonctions à moitié faites. On coupe bien en gardant **un chemin complet, étroit**, qu'une vraie personne peut parcourir du début à la fin.

## Quand l'activer

- « On n'aura jamais tout pour mars », une V1 qui grossit chaque semaine.

## Quand ne pas l'activer

- Personne ne sait quel problème on résout : `decision-spec`.
- La seule chose à couper est une obligation : sécurité, données personnelles, accessibilité, facturation correcte. **Ces lignes ne se négocient pas.**

## Procédure

### 1. Nommer la personne et son résultat

« Karim, plombier, envoie son premier devis depuis son téléphone, sur le chantier. » Une personne, un résultat, un lieu. S'il y en a trois, en choisir une.

### 2. Dérouler le chemin

Écrire ses gestes, du premier au résultat, sept à douze. Tout ce qui n'est **pas** sur ce chemin est candidat à la coupe.

### 3. Classer chaque élément

| Question | Décision |
|---|---|
| Sans lui, Karim n'atteint pas le résultat ? | Garder |
| Peut-on le faire à la main pour les 20 premiers clients ? | Faire à la main |
| Peut-on fixer une seule valeur au lieu d'un réglage ? | Fixer |
| Est-ce un cas rare que l'on peut détecter et traiter par message ? | Détecter, prévenir |
| Le reste | Pas maintenant |

### 4. Couper en largeur, jamais en qualité

Moins de formats, moins de réglages, moins de publics. Pas moins de messages d'erreur, pas une saisie qui se perd. Ce qui reste doit être **mieux** fini qu'avant, puisqu'il y en a moins.

### 5. Poser les coutures

Pour chaque « pas maintenant », dire ce qui doit rester possible sans tout refaire. Souvent rien. Parfois une ligne : « Garder la devise avec le montant, même si tout est en euros. »

### 6. Écrire les refus

Une liste datée : quoi, pourquoi, **quel fait ferait changer d'avis**. « Export comptable : quand cinq clients l'auront demandé. » Un refus écrit cesse de revenir en réunion.

### 7. Vérifier que c'est livrable

Un parcours, une à trois semaines par lot, un premier utilisateur nommé avec une date. Si la première version dépasse six semaines, recommencer à l'étape 1 avec un résultat plus petit.

### 8. Rendre

La phrase de l'étape 1, le chemin, le tableau garder / à la main / fixer / plus tard, les coutures, les refus, le premier utilisateur et la date.

## Exemples

### Réussi : 31 fonctions, 9 gestes

> Résultat : un devis envoyé depuis un chantier. Gardé : client, lignes, total, envoi. À la main : l'import du catalogue, fait par nous pour les vingt premiers. Fixé : un seul modèle, une seule TVA par ligne au taux choisi. Plus tard : signature, relances, statistiques. Quatre semaines.

Karim va au bout le premier jour.

### Réussi : une couture à 20 minutes

> Une seule langue pour commencer, mais les textes sont dans un fichier à part. Coût : 20 minutes maintenant, deux semaines évitées.

### Contre-exemple : 60 % de tout

> Les 31 fonctions sont gardées, chacune « en version simple ». Six mois plus tard, on peut commencer un devis, une facture et un planning. Rien ne se termine.

## Limites et modes d'échec

- « À la main » a un plafond. Écrire le nombre de clients à partir duquel cela casse.
- Un marché réglementé ou un remplacement complet peut imposer un minimum plus large. Le dire, avec la liste.
- Une version étroite peut décevoir un public qui n'était pas visé : ne pas la montrer partout.
