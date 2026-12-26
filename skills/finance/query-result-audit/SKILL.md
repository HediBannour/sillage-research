---
name: query-result-audit
description: Vérifie un chiffre issu d'une requête ou d'un tableur avant qu'il ne parte en réunion, par des recoupements rapides (total connu, doublons, période, jointures, valeurs absentes), et dit ce qui est sûr. Utiliser quand un chiffre surprend, quand une requête vient d'être écrite ou générée, ou avant un envoi à la direction. Ne pas utiliser pour définir l'indicateur, ni pour optimiser une requête lente.
metadata:
  domain: finance
  version: "1.0"
---

# Vérifier un chiffre avant de l'envoyer

Une requête fausse ne plante pas. Elle rend un nombre, avec deux décimales. Le doute doit donc venir de vous, avant la réunion.

## Quand l'activer

- Chiffre surprenant, requête neuve ou écrite par un assistant, envoi à la direction.

## Quand ne pas l'activer

- Le mot lui-même est disputé, comme « client actif » : `metric-contract`.
- La requête est juste mais trop lente.

## Procédure

### 1. Écrire l'ordre de grandeur attendu

**Avant** de regarder. « Environ 400 commandes par jour, donc 12 000 par mois. » Un écart de plus de 20 % demande une explication, dans les deux sens. Les bonnes surprises se vérifient deux fois.

### 2. Recouper avec une source indépendante

Le même total vu autrement : comptabilité, écran du produit, relevé bancaire, comptage à la main sur une journée. Une autre requête sur la même table n'est pas indépendante.

### 3. Compter les lignes à chaque étape

```sql
SELECT count(*), count(DISTINCT order_id) FROM orders WHERE created_at >= '2026-11-01' AND created_at < '2026-12-01';
SELECT count(*), count(DISTINCT o.order_id) FROM orders o JOIN order_lines l ON l.order_id = o.order_id WHERE …;
```

Si le premier nombre grandit après une jointure alors que le second ne bouge pas, chaque commande est comptée plusieurs fois. **C'est l'erreur la plus fréquente**, et elle gonfle toujours les sommes.

### 4. Passer les sept pièges

| Piège | Contrôle |
|---|---|
| Jointure qui multiplie | Lignes contre identifiants distincts |
| Jointure qui retire | Compter les absents avec `LEFT JOIN … IS NULL` |
| `NULL` | `<> 'annulé'` écarte aussi les vides |
| Fin de période | `<= '2026-11-30'` perd presque tout le 30 |
| Fuseau horaire | Ventes du 1er à 0 h 30 rangées la veille |
| Annulés, tests, internes | Les compter, puis décider |
| Moyenne de moyennes | Recalculer depuis les totaux |

### 5. Suivre un cas à la main

Prendre un client réel. Calculer son chiffre avec ses factures. Comparer. Un seul cas trouve souvent ce que dix relectures ratent.

### 6. Regarder les bords

Les cinq plus grandes valeurs, les cinq plus petites, le premier et le dernier jour, les lignes sans catégorie. Une commande à 1 000 000 € est rarement une bonne nouvelle.

### 7. Rendre

Le chiffre, avec période, périmètre et heure d'extraction ; les recoupements faits **et leur écart** ; ce qui est exclu ; un niveau de confiance en mots : recoupé, plausible, ou à ne pas diffuser. La requête en annexe.

## Exemples

### Réussi : 1,8 fois trop

> Attendu : 310 000 €. Obtenu : 558 000 €. 4 120 lignes pour 2 290 commandes : la jointure sur les lignes répète le total de la commande. Somme refaite avant la jointure : 311 400 €. Comptabilité : 311 400 €.

L'ordre de grandeur écrit d'avance a déclenché la recherche.

### Réussi : dire que l'on ne sait pas

> Écart de 3 % avec la comptabilité, non expliqué à midi. Envoyé : « 311 000 €, à 3 % près. Écart en cours d'analyse, réponse demain. »

### Contre-exemple : le tableur propre

> Le total est mis en forme, en gras, avec une flèche verte. Personne n'a comparé. Les commandes de test, 41 000 €, sont dedans.

La présentation a tenu lieu de preuve.

## Limites et modes d'échec

- Deux sources peuvent partager la même erreur. Un cas suivi à la main reste indispensable.
- Un recoupement exact n'est pas toujours possible : dater l'extraction, les données bougent.
- Pour un chiffre réglementaire ou comptable, la validation appartient à la personne responsable.
