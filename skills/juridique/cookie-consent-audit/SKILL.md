---
name: cookie-consent-audit
description: Contrôle les cookies et autres traceurs d'un site et la fenêtre qui demande l'accord, en observant ce qui est posé avant tout choix, après un refus, après un accord et après un retrait, puis sépare ce que la règle française exige de ce que la CNIL conseille. Utiliser avant de mettre en ligne ou de refondre un site, quand on ajoute une mesure d'audience, une publicité ou une vidéo intégrée, ou quand on demande « notre bandeau est-il en règle ? ». Ne pas utiliser pour la demande d'une personne sur ses données (voir data-subject-request), pour relire le contrat d'un prestataire (voir dpa-review), ni comme avis juridique.
metadata:
  domain: juridique
  version: "1.0"
---

# Ce que le site pose vraiment

Un bandeau impeccable peut s'afficher au-dessus de quinze traceurs déjà posés. La question n'est pas « avons-nous un bandeau ? ». C'est : **que se passe-t-il quand quelqu'un ne clique sur rien ?**

## Quand l'activer

- Mise en ligne, refonte, nouvel outil de mesure, régie publicitaire, carte ou vidéo intégrée.
- « Notre bandeau est-il en règle ? », « peut-on s'en passer ? ».
- Une plainte, ou un client qui le demande dans un questionnaire.

## Quand ne pas l'activer

- Quelqu'un demande ses données ou leur effacement : `data-subject-request`.
- Un contrat de sous-traitance à relire : `dpa-review`.
- La fenêtre est à construire, la règle est connue : le composant `consent-banner`.
- La CNIL a écrit : un avocat, aujourd'hui.

## Procédure

### 1. Cadrer

Les adresses, l'application, les espaces avec connexion, les pays des visiteurs, qui publie. En France : article 82 de la loi Informatique et Libertés, lignes directrices et recommandation de la CNIL. Ailleurs dans l'Union, la même directive, avec une autre autorité et d'autres détails.

L'éditeur du site répond aussi des traceurs **de ses partenaires**.

### 2. Observer quatre moments

Navigateur neuf, sans bloqueur. Deux pages à chaque fois, et une capture réseau (fichier HAR) par moment :

| Moment | Ce que l'on fait |
|---|---|
| **Rien** | Arriver, faire défiler, ouvrir une autre page. Ne pas toucher à la fenêtre |
| **Refus** | Refuser tout |
| **Accord** | Accepter tout |
| **Retrait** | Après l'accord, retirer |

`scripts/har-trackers.mjs rien.har refus.har accord.har` compare les captures : hôtes d'autres sites, cookies, durées. Il ne voit pas le **stockage du navigateur** : le lire dans l'onglet Stockage. Un sous-domaine confié à un tiers (`stats.votre-site.fr`) passe pour le vôtre : demander à qui il appartient.

Une capture contient des clés de session : la garder sur le poste, l'effacer après, ne l'envoyer à personne.

Sans accès au site, demander ces captures. **Ne jamais deviner la liste.**

### 3. Classer chaque traceur par ce à quoi il sert

| À quoi il sert | Accord nécessaire ? |
|---|---|
| Se souvenir du choix fait dans la fenêtre | Non |
| Connexion au compte, et sécurité de cette connexion | Non |
| Panier, facturation | Non |
| Langue ou présentation, quand on s'y attend | Non |
| Répartition de la charge entre serveurs | Non |
| Nombre d'articles gratuits d'un site payant | Non |
| Mesure d'audience | Non, **si toutes** les conditions ci-dessous |
| Publicité, reciblage, affiliation, suivi d'un site à l'autre | **Oui** |
| Carte, vidéo ou bouton de partage qui pose un traceur | **Oui** |
| Un même traceur pour deux usages, dont un ci-dessus | **Oui** |
| On ne sait pas | Le retirer, ou traiter comme un oui |

Mesure d'audience sans accord : pour le **seul** compte de l'éditeur, statistiques anonymes seulement, aucun suivi sur d'autres sites, aucun recoupement, rien de transmis à un tiers. « Sans cookie » ne suffit pas : lire ou écrire quelque chose sur l'appareil compte autant.

### 4. Lire la fenêtre, en séparant deux colonnes

**Exigé :**

1. Rien de soumis à accord avant un « oui » clair. Continuer, faire défiler, fermer : ce n'est pas un oui.
2. Dit **avant** le choix, avec des mots simples : à quoi cela sert, qui s'en sert (liste complète et à jour), comment accepter ou refuser, ce que cela change, comment revenir dessus.
3. Aucune case cochée d'avance. Un choix par usage reste possible. Pas d'accord caché dans des conditions générales.
4. Refuser est aussi simple qu'accepter.
5. Revenir sur son accord est aussi simple que le donner, à tout moment, et cela **agit**.
6. On peut le prouver.

**Conseillé :** « Tout refuser » sur le même écran, de même taille et de même forme que « Tout accepter » ; se souvenir du refus aussi longtemps que de l'accord, six mois étant une bonne durée ; un lien « Gérer mes cookies » sur chaque page. Pour une mesure d'audience exemptée : traceur de treize mois au plus, données gardées vingt-cinq mois au plus, une mention dans la politique de confidentialité.

« Continuer sans accepter » peut remplacer « Tout refuser », s'il se voit aussi bien. Un refus rangé derrière « Paramétrer » est l'écart le plus courant : un clic d'un côté, trois de l'autre.

### 5. Essayer le retrait

Accepter, retirer, recharger. Les traceurs sont-ils encore **lus** ? Un interrupteur qui change de couleur sans rien arrêter est pire que rien.

### 6. Vérifier la preuve

Captures d'écran datées de chaque version, configurations successives, versions du code. Une clause où le partenaire « s'engage à recueillir le consentement » ne suffit pas.

### 7. Corriger dans l'ordre

1. **Retirer** ce dont personne ne se sert. Un site qui ne pose que des traceurs exemptés n'a pas besoin de fenêtre.
2. Bloquer ce qui part avant le choix. C'est souvent un réglage par défaut du gestionnaire de balises.
3. Rendre le refus visible, et réel.
4. Les textes, la liste, les durées, la preuve.

### 8. Rendre

Date, navigateur, adresses essayées. Le tableau des traceurs : *nom, posé par qui, à quoi il sert, durée, présent à quel moment, accord nécessaire*. Les écarts, chacun avec sa preuve, en trois groupes : **exigé, conseillé, à trancher par un juriste**. Les corrections, avec un nom. En tête : « Relevé du *[date]*, sans valeur d'avis juridique. »

## Exemples

### Réussi : le bandeau en trop

> Site d'un hôtel. Rien cliqué : trois hôtes extérieurs, dont une carte et un lecteur vidéo. Le bandeau, lui, était complet et traduit en quatre langues.
> La carte devient une image avec un lien. La vidéo se charge au clic. Il reste une mesure d'audience qui remplit toutes les conditions. **Le bandeau est retiré.**

Le meilleur bandeau est celui dont on n'a plus besoin.

### Réussi : exigé ou conseillé

> « Notre refus est derrière *Personnaliser*. C'est interdit ? »
> Exigé : refuser doit être aussi simple qu'accepter. Chez vous, un clic contre trois : c'est un écart. Conseillé : un bouton de même taille, au même endroit. Un juriste dira ce que vous risquez ; le bouton, lui, se pose cet après-midi.

La réponse dit ce qui relève de la règle, ce qui relève du conseil, et ce que personne ici ne peut dire.

### Contre-exemple : l'audit imaginaire

> « Votre site utilise probablement un outil de statistiques et un pixel publicitaire. Ajoutez un bandeau avec un bouton Accepter et vous serez en conformité. »

Personne n'a regardé le site, le refus a disparu, et la conformité est promise par quelqu'un qui ne peut pas la donner.

## Limites et modes d'échec

- Un relevé vaut pour un lieu, une heure, un navigateur. Une campagne ou un compte connecté changent la liste. Le refaire à chaque nouvelle balise.
- Refuser l'accès au site à qui refuse les traceurs : la CNIL juge au cas par cas. Un avocat.
- Applications mobiles et courriels suivis par un pixel : d'autres outils, et un texte à part de la CNIL, de mars 2026, pour les courriels.
- Règles vérifiées en décembre 2026 : lignes directrices 2020-091, recommandation 2020-092 modifiée le 18 décembre 2025. Une réforme européenne est en discussion ; tant qu'elle n'est pas votée, elle ne change rien.
