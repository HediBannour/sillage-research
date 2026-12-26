# Compteur en direct

[English](README.en.md)

Qui est là, où, en ce moment : un Worker et un Durable Object de Cloudflare, prévus pour le plan gratuit. Le site affiche `Demo Mode` tant que rien n'est branché.

## Ce qui est compté

| Affiché | Ce que c'est vraiment |
| --- | --- |
| En ligne maintenant | Les onglets ouverts et visibles. Un onglet caché depuis deux minutes ne compte plus. |
| Visiteurs ce mois-ci | Les navigateurs venus au moins une fois depuis le 1er du mois, en temps universel. |
| Depuis le lancement | La somme des mois. Une personne venue trois mois de suite compte trois fois. |

Ce sont des ordres de grandeur, pas une mesure d'audience certifiée. Un navigateur privé recompte à chaque visite, et un script malveillant peut gonfler le total : rien n'identifie les visiteurs, donc rien ne permet de les dédoublonner à coup sûr. Vingt connexions par minute et par adresse freinent un script ; plusieurs adresses passent outre.

## Ce qui est gardé

- Par mois : un nombre.
- Par mois et par ville : le pays, la ville, une position arrondie au degré (une centaine de kilomètres) et un nombre. Effacé après treize mois.
- Une ville n'est nommée, et l'arrivée de quelqu'un n'y est montrée sur le globe, qu'à partir de trois visiteurs dans le mois.

L'adresse IP n'est jamais écrite, ni dans la base ni dans les journaux de ce code. Le Worker lit la ville dans `request.cf`, puis envoie à l'objet qui écrit une requête neuve, sans aucun en-tête du visiteur. Sur l'appareil, une seule valeur : le mois de la dernière visite comptée. Avec « Ne pas me suivre » ou Global Privacy Control, la page lit les totaux et n'entre pas dans le compte.

Cloudflare, comme tout hébergeur, voit passer les adresses. Et selon votre pays, même un compteur anonyme peut demander une mention ou un accord : à vérifier avant de publier.

## Essayer sur votre machine

Sans compte. Le premier lancement télécharge `wrangler`.

```bash
pnpm --filter @sillage/telemetry dev
```

Puis, dans un second terminal, le site branché dessus :

```bash
VITE_TELEMETRY_URL=http://localhost:8787 pnpm dev
```

Vérifier le Worker de bout en bout, avec quarante faux navigateurs :

```bash
pnpm --filter @sillage/telemetry check
```

## Mettre en ligne, gratuitement

Il faut un compte Cloudflare gratuit. Aucune carte bancaire n'est demandée pour ce qui suit.

**1. Le site.** Le mettre en ligne d'abord : les commandes sont dans [Publier votre copie](../../docs/guides/publier.md).

**2. Le compteur.** Dans `packages/telemetry/wrangler.toml`, `ALLOWED_ORIGINS` autorise <https://sillageresearch.com>. Une copie du projet y met l'adresse de son propre site, sans barre finale. Puis :

```bash
cd packages/telemetry && npx wrangler@4 deploy
```

La commande donne l'adresse du Worker, par exemple `https://sillage-pulse.votre-compte.workers.dev`.

**3. Les relier.** Le site lit l'adresse au moment de sa construction :

```bash
cd ../..
VITE_TELEMETRY_URL=https://sillage-pulse.votre-compte.workers.dev pnpm build
npx wrangler@4 pages deploy apps/showcase/dist --project-name sillage-research
```

Le badge `Demo Mode` disparaît.

Si le site se publie depuis GitHub à chaque envoi, cette adresse se met dans une variable du projet Pages, `VITE_TELEMETRY_URL`. Le Worker, lui, se publie à part, avec la commande de l'étape 2.

## Ce que le plan gratuit permet

Limites publiées par Cloudflare, lues en décembre 2026. Elles changent : [page officielle](https://developers.cloudflare.com/durable-objects/platform/pricing/).

| Limite par jour | Ce que ce compteur consomme |
| --- | --- |
| 100 000 requêtes | Une par page ouverte. Les annonces envoyées aux navigateurs ne comptent pas. |
| 100 000 lignes écrites | Quatre au plus par visiteur et par mois. |
| 5 millions de lignes lues | Une dizaine par page ouverte, plus 160 toutes les trente secondes au plus pour les villes affichées. |
| 13 000 Go-s de calcul | Presque rien : l'objet dort entre deux arrivées, et répond aux `ping` sans se réveiller. |

Au-delà, le compteur s'arrête jusqu'à minuit en temps universel et le site continue sans lui. Le plan gratuit ne facture pas de dépassement. La limite par adresse n'y change rien : une connexion refusée compte aussi comme une requête.

## Les fichiers

| | |
| --- | --- |
| `src/worker.ts` | L'entrée, et l'objet `Pulse` qui tient les connexions et la base |
| `src/rules.ts` | Les règles : mois, origines, arrondi des positions |
| `src/client.ts` | Le côté navigateur, sans bibliothèque |
| `src/protocol.ts` | Les messages échangés |
| `check.mjs` | Les vérifications, sur votre machine |
