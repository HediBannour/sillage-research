# Banc d'essai des skills

[English](README.en.md)

La même demande, au même modèle, sans puis avec le skill. Un second modèle lit chaque réponse seule et décide, critère par critère, si elle est satisfaite. Il ne sait pas qu'il existe deux versions.

- `plan.json` : les cas, les modèles et le nombre d'essais.
- `results/<date>.json` : toutes les réponses et tous les verdicts. Aucune réponse n'a été triée ni relancée.

```bash
node scripts/bench.mjs                 # reprend là où il s'est arrêté
node scripts/bench.mjs ticket-triage   # un seul skill, pour essayer
node scripts/bench.mjs --fresh         # nouveau relevé
```

Le fichier de `results/` n'est écrit que si tous les cas du plan sont complets.

Le script passe par la commande `claude` déjà connectée. Il refuse de démarrer si une clé API est présente dans l'environnement, pour ne pas facturer sans le dire.

## Comment les cas sont choisis

- Le cas mesuré est toujours **le premier** de l'`eval.json` du skill. Il est fixé avant de voir une seule réponse.
- Aucun cas ne reprend l'exemple de son skill : ni les mots, ni les nombres, ni la situation. `pnpm check:skills` refuse les deux premiers, la relecture s'occupe du troisième.
- La demande dit la date du jour dès qu'un délai ou un rendez-vous en dépend.
- **Un cas qui a servi à corriger un skill ne sert plus à le mesurer.** On en écrit un neuf.
- Le relevé garde l'empreinte de chaque skill mesuré. Si le texte change, `pnpm check:skills` signale qu'il faut remesurer.

## Les relevés

| Fichier de `results/` | Skills | Sans | Avec | À savoir |
|---|---|---|---|---|
| `2026-12-22` | 31 | 358 | 501 sur 525 | Celui que le site montre. Onze skills y ont été corrigés d'après leurs échecs, puis mesurés sur un cas neuf : les sept nommés plus bas, puis `accessible-journey-check`, `incident-review`, `first-contact-message` et `yearly-review-prep`. Quatre n'apportent rien que l'on puisse mesurer, parce que le modèle seul réussit déjà : `caption-timing`, `diff-risk-review`, `zero-downtime-migration` et `data-subject-request`. |
| `2026-12-22-deuxieme-passage` | 31 | 356 | 484 sur 525 | Avant ces quatre dernières corrections. `accessible-journey-check` (14 et 14 sur 18) et `incident-review` (10 et 10 sur 18) n'y apportaient rien, `yearly-review-prep` un seul critère (13 et 14 sur 18). `first-contact-message` plafonnait à 11 sur 18, sur un cas qui ne disait pas la date du jour. |
| `2026-12-22-premier-passage` | 20 | 230 | 304 sur 327 | Avant toute correction. Sept skills ont ensuite été repris : `incident-first-hour`, `landing-proof-page`, `pipeline-truth`, `sales-to-cs-handoff`, `data-breach-first-day`, `ticket-triage` et `cohort-retention-read`, ce dernier deux fois (9, puis 7, puis 12 sur 15). `data-breach-first-day` y faisait **moins bien** que le modèle seul (12 contre 15) et `cohort-retention-read` n'apportait rien (9 et 9). |
| `2026-12-21` | 10 | 118 | 162 sur 171 | **À ne pas citer.** Une partie des cas reprenait l'exemple de leur propre skill : la réponse était dans la question. |

## Limites

- Les critères ont été écrits par l'auteur des skills. Le juge est aveugle, les critères ne le sont pas.
- Un seul cas par skill, trois essais par version : assez pour voir un grand écart, pas un petit.
- Corriger puis remesurer, même sur un cas neuf, avantage les skills corrigés. Le premier passage reste publié pour cela.
- Sur certains cas, le modèle seul obtient déjà le maximum. Le skill n'y apporte rien de mesurable, et le site le dit.
- Un seul modèle testé. Un modèle plus fort aurait moins à gagner, un plus faible peut-être davantage.
- Les skills absents de `plan.json` n'ont pas été mesurés.
- C'est la version française qui a été mesurée. L'anglais de `en/skills/` en est la traduction, pas un second essai.
