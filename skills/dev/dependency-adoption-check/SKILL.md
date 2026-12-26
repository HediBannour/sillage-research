---
name: dependency-adoption-check
description: Évalue une bibliothèque avant de l'adopter, avec des faits vérifiés (licence, entretien, poids réel, surface d'attaque, coût de sortie) et une comparaison avec « l'écrire soi-même » et « ne rien faire ». Utiliser quand on propose d'ajouter un paquet, de changer de bibliothèque, ou quand une dépendance semble abandonnée. Ne pas utiliser pour une mise à jour mineure d'un paquet déjà en place.
metadata:
  domain: dev
  version: "1.0"
---

# Adopter une dépendance, ou pas

Une dépendance s'ajoute en dix secondes et se retire en trois semaines. La question n'est pas « est-elle bonne ? » mais « que se passe-t-il si elle s'arrête ? ».

## Quand l'activer

- « On pourrait prendre telle bibliothèque », choix entre deux paquets, dernière version datant de trois ans.

## Quand ne pas l'activer

- Mise à jour de correction : lire le journal des changements et lancer les tests.
- Choix d'un service hébergé avec des données clients : ajouter `dpa-review`.

## Procédure

### 1. Écrire le besoin en une ligne

« Formater des dates dans trois langues. » Si la ligne contient deux « et », il y a peut-être deux besoins, dont un que la plateforme couvre déjà.

### 2. Poser trois options

1. **Rien** : la plateforme ou une dépendance présente le fait déjà ?
2. **L'écrire** : combien de lignes, quels cas difficiles ? Fuseaux horaires, cryptographie, analyse de formats : non. Un délai anti-rebond : oui.
3. **L'adopter**.

### 3. Vérifier le nom, avant toute installation

Un nom inventé par un assistant, ou à une lettre du vrai, peut avoir été enregistré par quelqu'un de malveillant. Partir du dépôt officiel pour trouver le nom du paquet, jamais l'inverse. Installer, c'est déjà exécuter : lire les scripts d'installation d'abord, avec `npm view <paquet> scripts`.

### 4. Vérifier, à la source et avec la date

| Fait | Où regarder | Signal d'arrêt |
|---|---|---|
| Licence | Fichier `LICENSE` du dépôt, pas le badge | Absente, ou incompatible avec votre usage |
| Entretien | Dernière version, réponses aux tickets récents | Failles ouvertes sans réponse |
| Personnes | Combien publient | Une seule, sur un paquet critique |
| Poids | Mesuré dans **votre** build, avec vos imports | Dépasse le budget de la page |
| Dépendances | `npm ls --all` dans la branche d'essai, arbre complet | Des dizaines pour une petite fonction |
| Installation | Scripts lancés à l'installation | Script inconnu qui télécharge |
| Sécurité | `npm audit`, base OSV | Faille exploitable dans votre usage |

Un nombre d'étoiles n'est pas dans le tableau : il mesure la renommée.

**Aucun fichier de licence signifie tous droits réservés.** On peut lire, pas copier.

### 5. Essayer le cas difficile

Pas l'exemple du README : votre pire cas. Une heure, dans une branche jetée ensuite, installé avec `--ignore-scripts`. Noter ce qui a surpris.

### 6. Estimer la sortie

Combien de fichiers l'importeront ? Si c'est plus de cinq, la placer derrière un module à vous, avec votre vocabulaire. Le jour venu, un seul fichier change.

### 7. Rendre

Une recommandation en une phrase, les trois options, le tableau avec les dates de vérification, le résultat de l'essai, le coût de sortie, et **ce qui ferait changer d'avis**.

## Exemples

### Réussi : ne pas adopter

> Besoin : copier un texte. Proposé : un paquet de 4 Ko. La plateforme a `navigator.clipboard.writeText`. Option « rien » retenue, six lignes avec le cas d'échec.

### Réussi : adopter avec une clôture

> Besoin : éditeur de texte riche. L'écrire : non. Deux candidats vérifiés le même jour. Retenu : celui dont trois personnes publient. Enfermé dans `editor/`, importé par un seul fichier. Alerte notée : si aucune version ne sort pendant un an, on réévalue.

La condition de sortie est écrite le jour de l'entrée.

### Contre-exemple : la popularité

> « 40 000 étoiles, tout le monde l'utilise, on y va. »

Licence non lue, poids non mesuré, dernière version non regardée. Rien ici n'est un argument pour ce projet.

## Limites et modes d'échec

- Une bibliothèque sans activité peut être simplement **finie**. Regarder les tickets ouverts avant de conclure.
- La compatibilité de licences peut demander un avis juridique, surtout pour un produit distribué.
- Les faits vieillissent : refaire une évaluation qui a plus de six mois avant de s'y fier.
