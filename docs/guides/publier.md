# Publier votre copie

[English](publier.en.md)

De la copie sur votre machine au dépôt public, puis au site en ligne. Deux comptes gratuits suffisent : GitHub, et un hébergeur de fichiers. Cloudflare Pages est pris en exemple.

## 1. Dire où est le dépôt

```bash
pnpm catalog --repo votre-compte/sillage-research
```

L'adresse s'inscrit dans `sillage.config.json`, puis dans chaque commande d'installation. À faire avant le premier envoi : tant qu'elle manque, les contrôles de GitHub s'arrêtent dessus.

## 2. Dire qui publie

Les lignes de `publisher`, dans `sillage.config.json`, remplissent la page « Mentions et données » : nom, adresse, contact, compte X (`xHandle`, sans l'arobase), hébergeur. Le contact et le compte X s'affichent aussi en bas de chaque page. Ce qui est obligatoire dépend du pays, et du fait de publier à titre professionnel ou non. Pour rester anonyme, quand la loi le permet, mettre `anonymous` à `true` et laisser le nom et l'adresse vides : la page le dit.

Dans le même fichier, `agentLogos` décide des logos de Claude et de ChatGPT sur le bouton « Try MCP ». Ce sont des marques : [Anthropic](https://www.anthropic.com/legal/trademark-guidelines) et [OpenAI](https://openai.com/brand/) demandent un accord avant qu'on les affiche. Sans cet accord, mettre `false` : le bouton garde ses mots. Le logo de GitHub, lui, est permis pour un lien vers son dépôt.

## 3. Régler GitHub

| Où | Quoi | Pourquoi |
|---|---|---|
| Settings, Advanced Security | Activer « Private vulnerability reporting » | `SECURITY.md` et le code de conduite y envoient les gens |
| Issues, Labels | Créer l'étiquette `navigateur` | Posée sur une proposition, elle lance les essais dans un vrai Chrome |
| Settings, Social preview | Envoyer `docs/images/social.jpg` | L'image qui s'affiche quand on partage le dépôt |
| À côté de « About » | L'adresse du site et les sujets : `react`, `tailwindcss`, `shadcn`, `ai-agents`, `mcp` | On trouve le dépôt par là |

## 4. Mettre le site en ligne

Le site est fait de fichiers, une page chacun : aucun serveur à tenir.

```bash
pnpm catalog --site https://sillageresearch.com   # l'adresse publique, sans barre finale
pnpm build
npx wrangler@4 login
npx wrangler@4 pages project create sillage-research --production-branch main
npx wrangler@4 pages deploy apps/showcase/dist --project-name sillage-research
```

Lancée par un agent IA, la commande `pages project create` part vers Workers et s'arrête sur une erreur. Lui faire ajouter `--force`, pour cette commande seulement.

La dernière commande donne l'adresse du site. Si Cloudflare en a choisi une autre, relancer `pnpm catalog --site` avec la bonne, puis `pnpm build` et `pages deploy` : les fiches installables, le plan du site et les images de partage portent cette adresse.

Pour publier à chaque envoi, relier le dépôt depuis le tableau de bord : Workers & Pages, Create, Pages, Connect to Git. Commande `pnpm build`, dossier `apps/showcase/dist`, rien d'autre : la version de Node est lue dans `.nvmrc`. Les trois réglages possibles sont dans [`.env.example`](../../.env.example), tous facultatifs.

Chez un autre hébergeur, vérifier deux choses. `/effects/border-beam` doit rendre le fichier `effects/border-beam.html`, et une adresse inconnue doit rendre `404.html` avec le code 404. Le fichier `_headers` n'est lu que par Cloudflare : ses règles de sécurité et de cache sont à recopier.

### Le serveur MCP du site

`pnpm build` ajoute deux fichiers à `dist` : `_worker.js`, qui répond aux agents sur `/mcp` et `/en/mcp`, et `_routes.json`, qui ne le réveille que pour ces deux adresses. Il n'y a rien à régler. Le plan gratuit accepte 100 000 demandes par jour ; les autres pages sont de simples fichiers et n'entrent pas dans ce compte.

Pour qu'une seule machine ne puisse pas les épuiser, le plan gratuit offre une règle de limitation. Dans le tableau de bord du domaine, « Security rules », « Create rule », « Rate limiting rules » : adresse contenant `/mcp`, vingt demandes par IP en dix secondes, puis blocage. Elle demande que le domaine soit chez Cloudflare.

Chez un hébergeur de fichiers seuls, le site marche sans ce serveur. La page `/mcp` le dit, et celui de [`packages/mcp`](../../packages/mcp/README.md) se lance toujours sur une machine.

### Les robots de recherche et d'IA

Le `robots.txt` du site les laisse tous entrer, nomme ceux des principaux agents, et leur donne `sitemap.xml` et `llms.txt`. Cloudflare peut les arrêter avant : dans le tableau de bord du domaine, « Security », « Settings », « Bot traffic », « AI Crawler and Agent access policies », vérifier que Search, Agents et Training sont sur Allow. Laisser éteint « Enable Bot Preference Sync » : allumé avec une règle de blocage, il écrit ses propres interdictions en tête du fichier.

## 5. Vérifier, une fois en ligne

- [ ] `npx shadcn@latest registry validate votre-compte/sillage-research` répond « Registry is valid ».
- [ ] Dans un projet vide, `npx shadcn@latest add votre-compte/sillage-research/border-beam` installe la pièce.
- [ ] Un lien collé dans une messagerie montre un titre et une image.
- [ ] Sur la page `/mcp`, « Chercher » rend une réponse ; puis la commande de Claude Code affichée à côté marche.
- [ ] Une adresse inventée mène à « Page introuvable ».
- [ ] La page « Mentions et données » dit qui publie.
- [ ] `/robots.txt` est celui du dépôt, sans ligne ajoutée en tête.
- [ ] Dans la Search Console, `sitemap.xml` est lu, dans les deux langues.

## 6. Numéroter une version

Dans [CHANGELOG.md](../../CHANGELOG.md), donner un numéro à ce qui est « À venir », puis poser l'étiquette du même nom, `v0.1.0` par exemple. On installe alors une version précise : `border-beam#v0.1.0`.

## 7. Compter les visites, si vous le voulez

La section « En direct » affiche `Demo Mode` et des chiffres d'exemple tant qu'aucun compteur n'est branché. Pour de vrais chiffres, sans cookie ni adresse IP enregistrée, suivre [`packages/telemetry`](../../packages/telemetry/README.md).
