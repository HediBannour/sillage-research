# Contribuer

[English](CONTRIBUTING.md)

Une bonne contribution résout un problème précis et ne ressemble pas à ce qu'une IA produit sans consigne. Avant un gros chantier, ouvrir une discussion : deux phrases suffisent.

## Démarrer

```bash
pnpm install
pnpm dev        # le site, avec chaque pièce en direct (pnpm dev:en pour l'anglais)
pnpm check      # tous les contrôles sans navigateur
```

Les `README` des familles, `registry/`, `llms.txt`, `llms-full.txt`, `THIRD_PARTY_LICENSES.md`, `docs/SAAS_100_PLAN.md`, `packages/ui/index.ts`, et dans `en/skills/` les scripts et les fichiers d'exemple sont **générés** par `pnpm catalog`. Ne pas les modifier à la main.

La source est en français, commentaires compris. Le code, les props, les noms de fichiers et les identifiants d'exemple sont en anglais. Vous ne parlez qu'une des deux langues ? Envoyez la vôtre et dites-le : quelqu'un écrira l'autre.

## Ajouter un composant ou un effet

1. `packages/ui/<catégorie>/<nom>.tsx` : une fonction exportée, une interface `<Nom>Props` dont chaque prop est commentée. Aucun import hors de React, de `../lib` et de `../hooks`. Une valeur affichée se met dans une balise `<bdi>` : elle reste lisible de droite à gauche.
2. `packages/ui/<catégorie>/<nom>.meta.json` : quand l'employer, quand l'éviter, le détail qui compte, l'accessibilité, le clavier, les étiquettes.
3. `apps/showcase/src/demos/<nom>.demo.tsx` : les réglages du Studio, les réglages prêts et `usage`, qui écrit l'exemple copié.
4. La carte du catalogue joue toute seule ce que fait la pièce : voir [juste après](#la-carte-joue-seule). Son cadrage est le champ `mini` de la fiche : `width`, `zoom`, ou `fill` pour une scène qui remplit tout. Un `zoom` au-delà de 1 demande une `width`.
5. `pnpm catalog`, puis `pnpm check:copies <nom>` : ce que les gens copieront doit marcher seul.
6. Les situations qui cassent les composants ont leur banc : une scène dans `apps/showcase/cases/`, ce que l'on attend dans `scripts/cases/`. `pnpm check:cases` les rejoue toutes. La fiche affiche combien de vérifications manipulent le composant : zéro n'est pas accepté.
7. `pnpm weigh` pèse le composant. Son poids s'affiche sur sa fiche, et un contrôle refuse qu'il grossisse de plus de 10 % sans être repesé.
8. Il emploie une fonction absente de Chrome 123, Firefox 128 ou Safari 17.5 ? La déclarer dans `scripts/lib-needs.mjs`, avec ce que voit la personne sans elle.
9. `pnpm english` donne la liste des textes qui attendent leur anglais : voir [plus bas](#langlais).
10. Le site construit et ouvert, `node scripts/make-share.mjs <nom>` photographie l'image qui s'affiche quand on partage sa page.

### La carte joue seule

Personne ne devrait cliquer pour savoir à quoi sert une pièce. Dès qu'une carte se voit, une main dessinée s'en sert comme quelqu'un : elle appuie, écrit, glisse, choisit. En mouvement réduit, la carte reste sur son état le plus parlant.

| La pièce | Ce qu'on écrit |
|---|---|
| bouge d'elle-même | rien |
| attend un geste | `act`, dans la démo : la suite des gestes. Ce que la main sait faire est dans [`hand.tsx`](apps/showcase/src/vignettes/hand.tsx) |
| suit le pointeur sans fin | `act: endless(…)` |
| se dessine en arrivant | `draws: true` : elle attend qu'on la regarde |
| se déroule seule avant de servir | une scène à elle, avec `useRise` |
| s'allume par `:hover` | `useHover` : une main dessinée ne survole pas pour le navigateur |
| ne se comprend pas dans sa démo | une scène dans `apps/showcase/src/vignettes/` |

- Une cible se désigne par son rôle et son rang, jamais par son texte : le geste sert aux deux langues.
- Une carte est inerte, et plusieurs jouent à la fois. Une pièce qui écoute `document` ou `window` écarte ce qui vient d'ailleurs avec `concerns`, et ouvre ses fenêtres avec `openDialog` : les deux sont dans `packages/ui/lib`.
- `pnpm check:alive <famille>` regarde chaque carte jouer, pendant que quelqu'un écrit dans la page. Elle ne lui prend ni son focus, ni sa place, ni son presse-papiers.

### Ce que chaque composant respecte

| Sujet | Règle |
|---|---|
| Racine | Elle reçoit tous les attributs de sa balise, plus `ref`, `style` et `className`. Une place ou une taille de départ s'écrit `[:where(&)]:w-80` : le `className` de celui qui l'emploie gagne toujours. |
| Textes | Une seule constante `LABELS` et une prop `labels`. Aucun mot affiché ailleurs dans le code. Leur anglais s'ajoute dans `packages/ui/labels.en.ts`, dans le même ordre : sans lui, `pnpm catalog` s'arrête. Un nombre ou une date suit `locale`. |
| Couleurs | Ce que la personne choisit, tient ou lance, et son avancement : `mark` et `on-mark`. C'est là que se pose la couleur d'une marque. Le contenu et les données : `ink`. Jamais de texte en `text-mark` : seul un contraste de 3:1 lui est garanti. Le fond d'une fenêtre est `veil`. |
| Noms | `open` et `onOpenChange`, `value` et `onChange`, `defaultValue`. Un graphique prend `data` et `series`. |
| Champs | `id`, `name`, `required` et `disabled` vont au vrai champ : le composant marche dans un formulaire. |
| Hauteurs | Ce qui est dans le fil de la page se mesure en `svh`, ce qui flotte au-dessus en `dvh`. Sur un téléphone, la barre du navigateur se replie en cours de lecture : `dvh` change alors, et la suite de la page sauterait. Un seuil `@media (max-height)` franchi à ce moment-là changerait la page de la même façon : `30rem` pour un téléphone couché, une formule en `svh` pour le reste. |
| Fenêtres | Le focus revient d'où il vient, `Échap` ne ferme que la fenêtre du dessus. `contained` garde la pièce dans son parent, pour une démonstration. |
| Promesses | Une action refusée par le serveur rend ce qui était écrit et le dit. |
| Rendu serveur | `"use client"` en première ligne. Ni heure ni hasard lus pendant le rendu. Le site écrit chaque page d'avance, sans navigateur : une pièce qui n'y arrive pas arrête `pnpm build`. |

Un effet animé passe par `packages/ui/lib/canvas-surface.ts`. Il s'arrête hors de l'écran, plafonne la densité à 2, libère son contexte et garde une image fixe en mouvement réduit.

## Ajouter une transition CSS

Un dossier `craft/transitions/<nom>/` avec trois fichiers :

- `transition.css` : variables sur `:root`, préfixées par le nom de la transition ; chaque `--sr-*` a sa valeur de repli ; un bloc `prefers-reduced-motion`.
- `markup.html` : la structure minimale attendue.
- `fiche.md` : la question à laquelle la transition répond, quand ne pas l'employer.

Puis une démo dans `apps/showcase/src/demos/transitions/`.

## Ajouter un skill

Un dossier `skills/<domaine>/<nom>/` :

- `SKILL.md` : quand l'activer, quand ne pas l'activer, la procédure, deux exemples réussis, un contre-exemple, les limites.
- `eval.json` : cinq demandes réalistes avec des critères vérifiables, dont une où le skill **ne doit pas** s'appliquer. Une demande ne reprend jamais l'exemple du skill, et dit la date du jour quand un délai en dépend.
- `en/skills/<nom>/SKILL.md` : la même méthode en anglais. Ses scripts s'y copient tout seuls.

Aucun chiffre sans source. `pnpm check:skills` contrôle le format, pas le fond. Le premier cas est celui que l'on mesure : les règles sont dans [`bench/`](bench/README.md).

## Ajouter un site, une page, une démonstration, un kit ou un moteur

- Un site SaaS : `packages/saas-sites/<nom>/` avec `page.tsx` et `site.json` (métier, ouverture, trois principes, consigne). Il part d'un vrai site de son métier, qu'il cite, et n'en reprend ni code, ni texte, ni logo, ni image. Son nom, ses clients et ses prix sont inventés, et la page le dit. Ses couleurs, ses polices et ses arrondis tiennent dans `LOOK`, en haut du fichier ; les briques communes sont dans `packages/saas-sites/kit/`. Aucune autre ouverture ni aucune autre suite de sections ne doit lui ressembler : un test compare les cent. Son idée se touche dans la section `demo`. Le site construit et ouvert, `node scripts/check-sites.mjs --only=<nom>` le parcourt, et `--lecture` relit chaque écran.
- Une page : `packages/pages/<nom>/` avec `page.tsx` et `page.json` (niche, direction artistique, palette, ce qui est à garder et à remplacer). Elle a sa propre identité : aucune variable du dépôt, et une idée qu'aucune autre page n'a. Ses outils communs sont dans `packages/pages/lib/`, ses polices se déclarent dans `fonts.json` avec leur licence. La scène se compose sur `100svh` et continue de se dessiner jusqu'à `100lvh` : la barre du navigateur se replie sans rien décaler. Sa racine porte `text-balance` : `text-pretty` ajoute parfois une ligne dans Safari, et le bas d'un écran composé au plus juste sort du cadre. Formes, lumières et sons se calculent ; une donnée vraie cite sa source, le reste se dit inventé. Le site construit et ouvert, `node scripts/check-futures.mjs --only=<nom>` la parcourt.
- Une démonstration : `packages/demos/<numéro>-<nom>.json`. Elle montre un composant existant et explique le geste : d'où vient l'idée, pourquoi il marche, quand l'éviter.
- Un kit : `packages/saas-kits/<nom>/` avec `kit.json` et `src/`. Il se monte avec les composants du dépôt, sans autre paquet. Il n'a qu'une porte vers le serveur : une prop, décrite par un type. Sans elle, `sample.ts` répond à sa place, et se supprime une fois la porte écrite. `node scripts/check-kits.mjs` ouvre chacune de ses situations.
- Un moteur : `packages/motion-hub/<nom>/`, avec sa fiche et ses recettes. Le guide est dans [`packages/motion-hub`](packages/motion-hub/README.md). Sa licence et celles de ses dépendances se lisent avant tout : `pnpm catalog` s'arrête si un paquet sous GPL ou LGPL arrive.

La carte d'un site, d'une page, d'un kit ou d'un moteur joue un film de quelques secondes, muet et en boucle. Son tour s'écrit dans `scripts/films.mjs` : défiler, appuyer, tirer un curseur, approcher la caméra. Le site construit et ouvert, `GPU=1 node scripts/make-films.mjs <nom>` photographie l'affiche et tourne le film dans les deux langues ; il faut `ffmpeg`. À refaire quand la pièce change de visage.

## L'anglais

Le site, les fiches, les kits et les skills existent dans les deux langues. Rien ne se traduit au vol : chaque texte français a son anglais, écrit une fois.

| Ce que vous écrivez | Où va son anglais |
|---|---|
| Un texte d'interface d'un composant | `packages/ui/labels.en.ts` |
| Tout le reste du code, des fiches et des kits, commentaires compris | un dictionnaire de `en/`, un par sujet : la clé est le texte français, à la lettre près |
| La méthode d'un skill et ses références | `en/skills/<nom>/`, écrites à la main |
| Un document | le même nom, en `.en.md`, à côté ; ceux que le site montre sont dans `en/`. À la racine, c'est l'inverse : l'anglais a le nom court, le français finit en `.fr.md` |

- `pnpm english` liste ce qui manque, avec le dictionnaire et la ligne concernés. `pnpm check:english` vérifie qu'il ne reste rien, et que le code traduit compile encore.
- Un document et un skill portent l'empreinte du français qu'ils traduisent. Si le français change, le contrôle le dit : relire l'anglais, puis y écrire la nouvelle empreinte.
- Un papier français garde son nom entre parenthèses et en italique, à côté du mot anglais : `certificate of employment (*certificat de travail*)`.
- Un mot court a parfois deux sens : « Entrée » est `Enter` sur une touche, et `Input` sur un synthétiseur. La seconde traduction va dans `only`, en bas du dictionnaire, sous le dossier où elle vaut.
- Écrire l'anglais, pas le calquer. Une phrase traduite mot à mot se repère aussitôt.

## Liste avant d'envoyer

**Ce qui fait rejeter une proposition**

- [ ] Un dégradé, un halo ou une couleur qui ne dit rien. L'interface est en noir, gris et blanc ; la couleur vient de l'effet, des données ou d'un état.
- [ ] Une animation qui tourne alors que rien ne travaille.
- [ ] Une apparition en montée au défilement, une carte qui se soulève sans être cliquable.
- [ ] `transition: all`, ou une couleur, une durée ou une courbe écrite en dur.
- [ ] « Lorem ipsum », « Item 1 », « John Doe », un chiffre inventé présenté comme vrai.
- [ ] Du code, un texte ou une image pris ailleurs sans licence compatible ni crédit.

**Ce qu'elle doit montrer**

- [ ] Elle s'utilise entièrement au clavier, avec un focus visible.
- [ ] Elle a ses états vide, en attente et en erreur quand ils existent.
- [ ] Elle tient dans 320 px et se lit de droite à gauche.
- [ ] Elle marche sur fond noir et sur fond clair.
- [ ] En mouvement réduit, l'information passe toujours.
- [ ] J'ai retiré au moins un ornement, et l'écran est aussi clair.

La liste complète est dans [`craft/anti-slop.md`](craft/anti-slop.md), les règles de mouvement dans [`craft/motion.md`](craft/motion.md).

## Contrôles

| Commande | Ce qu'elle vérifie |
|---|---|
| `pnpm typecheck`, `pnpm lint`, `pnpm test` | types stricts, règles, fonctions pures |
| `pnpm check:tokens` | contrastes calculés dans les deux modes, variables inconnues, couleurs en dur |
| `pnpm check:skills` | format des skills et de leurs cas |
| `pnpm check:english` | rien ne manque en anglais, rien ne traîne, et le code traduit compile |
| `pnpm check:typo` | la typographie des textes affichés : apostrophes, espaces avant les signes |
| `pnpm check:pages` | chaque page construite, sans navigateur : titres, liens, images de partage, langue, poids |
| `pnpm check:copies` | chaque fichier copié depuis le site, dans un projet neuf |
| `pnpm check:alive` | chaque carte joue seule ce que fait sa pièce, sans rien prendre au visiteur, et se tait en mouvement réduit |
| `pnpm check:cases` | les situations limites : clavier étranger, promesse refusée, liste vide, deux doigts, place et taille imposées. Avec `--lent`, React redessine en retard, comme sur une machine chargée |
| `pnpm check` | tout ce qui précède, sauf les situations et l'affichage des copies |
| `pnpm check:all` | les mêmes, puis le site construit dans un vrai navigateur : parcours, pages, gestes, situations, sens de lecture, kits, pages futuristes, recettes, effets, site anglais (Chrome ou Chromium requis) |
| `GPU=1 pnpm check:all` | pareil, avec la carte graphique : trois fois plus rapide, et la fluidité des pages mesurée à la fin |
| `pnpm check:all --serie=kits` | le site construit, puis cette seule série. Un nom inconnu donne la liste. L'intégration continue en confie une à chaque machine |
| `node scripts/check-engines.mjs` | les pages et les gestes principaux dans Firefox et WebKit, si Playwright les a installés |
| `node scripts/check-futures.mjs --safari` | les pages futuristes aux tailles d'un téléphone et d'une tablette, dans WebKit, si Playwright l'a installé |
| `pnpm --filter @sillage/telemetry check` | le compteur, avec quarante faux navigateurs, sur votre machine |

Les contributions sont publiées sous la licence MIT du projet.
