---
name: automation-candidate-pick
description: Choisit quelle tâche répétitive automatiser en premier, en mesurant le temps réel, les exceptions et le coût d'une erreur, puis en simplifiant avant d'outiller et en gardant une sortie manuelle. Utiliser quand une équipe veut « mettre de l'IA » ou des automatisations, quand une tâche se répète chaque semaine, ou quand une automatisation existante casse sans bruit. Ne pas utiliser pour documenter une procédure, ni pour décider de supprimer un poste.
metadata:
  domain: ops
  version: "1.0"
---

# Quoi automatiser d'abord

On automatise volontiers la tâche la plus agaçante. Il faudrait automatiser celle qui revient souvent, se passe toujours pareil, et où l'erreur se voit. Ce sont rarement les mêmes.

## Quand l'activer

- « On perd un temps fou à… », projet d'automatisation, choix entre plusieurs idées.

## Quand ne pas l'activer

- La tâche n'a pas de règle écrite : `process-runbook` d'abord.
- La tâche ne devrait pas exister. La supprimer est la meilleure automatisation.

## Procédure

### 1. Observer, pas demander

Regarder la tâche trois fois, avec la personne qui la fait. Noter durée, interruptions, vérifications, et surtout les « ah, sauf quand… ». Les estimations de mémoire se trompent souvent du simple au double.

### 2. Remplir la fiche

| Mesure | Question |
|---|---|
| Fréquence | Combien de fois par mois ? |
| Durée | Minutes de travail, attente non comprise |
| Exceptions | Part des cas qui sortent de la règle |
| Entrée | Toujours au même format ? |
| Coût d'une erreur | Gêne, argent, ou tort à une personne ? |
| Détection | Combien de temps avant que l'on s'en aperçoive ? |

### 3. Calculer sans se mentir

Gain annuel = fréquence × durée × part sans exception × 12. Retirer la **surveillance** (compter 10 à 20 % du gain) et l'entretien. Diviser le coût de mise en place par le gain mensuel : au-delà d'un an, passer à la suivante.

### 4. Écarter d'abord

- Plus de 30 % d'exceptions : simplifier la règle, pas l'outil.
- Erreur grave **et** détectée tard : garder une personne.
- Moins de deux heures par mois : une liste à cocher suffit.
- Décision sur une personne (embauche, sanction, crédit) : règles légales propres.

### 5. Simplifier avant d'outiller

Supprimer les étapes que personne ne lit, demander l'information au bon format dès le départ, décider une fois pour toutes les cas flous. Souvent, la moitié du gain est là, le lendemain, gratuitement.

### 6. Choisir l'outil le plus simple

Un réglage existant, puis une formule, puis une automatisation sans code, puis un script, puis un modèle de langage. Un modèle sert quand l'entrée est du **texte libre** ; il est un mauvais choix pour additionner.

### 7. Démarrer en double

Deux semaines : l'automatisation propose, la personne compare. On passe au réel quand l'écart est connu. Ensuite : une alerte si elle **ne tourne pas**, un journal lisible, un bouton d'arrêt, et le mode manuel écrit.

### 8. Rendre

Les fiches comparées, le choix et ceux écartés avec leur raison, la simplification, l'outil, le plan de deux semaines, la personne responsable.

## Exemples

### Réussi : la tâche discrète

> L'équipe voulait automatiser les devis (4 h par mois, 60 % d'exceptions). Mesure : le renommage des photos de chantier prend 11 h par mois, 3 % d'exceptions, erreur visible aussitôt. Un script de vingt lignes. Les devis attendront un modèle unique.

### Réussi : supprimer

> Un rapport hebdomadaire de 3 heures. Ses six destinataires : personne ne l'ouvre depuis avril. Arrêté.

### Contre-exemple : l'agent pour tout

> « Un agent IA gère les remboursements de bout en bout. » 40 % de cas particuliers, erreurs vues au bilan, trois mois plus tard.

La tâche la moins adaptée a reçu l'outil le plus autonome.

## Limites et modes d'échec

- Un gain de temps n'est pas une économie tant que l'on ne dit pas à quoi sert le temps libéré.
- Une automatisation crée une dépendance à celui qui l'a écrite : deux personnes doivent pouvoir la réparer.
- Dire tôt aux personnes concernées ce qui change pour elles. Elles connaissent les exceptions.
