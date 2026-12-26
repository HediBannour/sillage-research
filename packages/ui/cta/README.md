<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# CTA Gallery

[English](README.en.md)

Des appels à l'action, du premier écran au bas de page. Chacun dit pourquoi il aide à décider, et ce qu'il ne faut pas lui faire dire.

## Dans la page

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`DownloadCta`](./download-cta.tsx) | Un bouton de téléchargement qui propose la bonne version, et laisse toutes les autres à un geste. | Pointeur, Clavier |
| [`SplitCta`](./split-cta.tsx) | Deux publics, deux chemins. La couture penche, et recule devant le côté que l'on approche. | Pointeur, Clavier, Navigation |
| [`StickyCta`](./sticky-cta.tsx) | Une barre qui rappelle l'action quand le bouton principal n'est plus à l'écran. Elle se retire dès qu'il revient. | Défilement, Navigation |
| [`UnfoldCta`](./unfold-cta.tsx) | Un bouton qui se déplie en champ, à l'endroit même où l'on a cliqué. On ne change ni de page ni d'idée. | Formulaire, Clavier, Attente |

## Au moment de s'engager

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`TrialCta`](./trial-cta.tsx) | Un bouton de prix qui dit la somme due aujourd'hui, puis la date et le montant de la suite. | Formulaire, Pointeur, Clavier |
| [`WaitlistTicket`](./waitlist-ticket.tsx) | Une liste d'attente qui rend un billet. Le talon se détache quand l'inscription est faite, pas avant. | Formulaire, Attente, Clavier |

Chaque composant a sa fiche dans `<nom>.meta.json` : quand l'employer, quand l'éviter, accessibilité, clavier.
