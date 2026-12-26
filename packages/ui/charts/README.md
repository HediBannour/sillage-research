<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Charts & Data

[English](README.en.md)

Des chiffres lisibles sur fond noir, sans bibliothèque de graphiques.

## Comparer et répartir

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`BarChart`](./bar-chart.tsx) | Des colonnes posées sur zéro. Celle que l'on vise écrit sa valeur au-dessus d'elle, les autres s'effacent. | Mesure, Pointeur, Clavier |
| [`DeltaBarChart`](./delta-bar-chart.tsx) | Ce qui a changé entre deux mesures, trié par ampleur, avec le sens du progrès. | Mesure |
| [`FunnelChart`](./funnel-chart.tsx) | Un parcours étape par étape. Chaque barre garde en hachures ce qu'elle vient de perdre, et la plus grosse perte est nommée. | Mesure |
| [`RadarChart`](./radar-chart.tsx) | Deux profils sur les mêmes critères. La forme dit le caractère, le tableau à côté dit les chiffres. | Mesure, SVG, Pointeur |
| [`SankeyChart`](./sankey-chart.tsx) | Ce qui circule d'une étape à l'autre. La largeur d'un ruban est sa quantité ; on vise une étape pour suivre les siens. | Mesure, SVG, Pointeur, Clavier |
| [`ScatterChart`](./scatter-chart.tsx) | Deux mesures par point. Il isole ceux qu'aucun autre ne bat, et dit pour chacun des autres qui fait mieux que lui. | Mesure, Pointeur, Clavier |
| [`ShareBar`](./share-bar.tsx) | Un tout et ses parts, sur une barre. Pour les comparer, chaque part descend sur sa ligne sans changer de longueur. | Mesure, Geste |
| [`SkillBenchmarkChart`](./skill-benchmark-chart.tsx) | La même tâche avec et sans skill : chaque score part de son point de départ, reculs compris. | Mesure |
| [`SpreadChart`](./spread-chart.tsx) | Toutes les mesures, pas leur moyenne. On déplace la limite acceptée, et l'on lit combien de mesures la dépassent. | Mesure, Geste, Pointeur, Clavier |
| [`StackedBarChart`](./stacked-bar-chart.tsx) | Un total et ce qui le compose. Isoler une série la pose sur la ligne de base, où elle se compare enfin. | Mesure, Pointeur, Clavier |

## Suivre dans le temps

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`ActivityHeatmap`](./activity-heatmap.tsx) | Une année d'activité, un carré par jour. L'intensité suit les habitudes, pas le record. | Mesure, Pointeur, Clavier |
| [`AreaChart`](./area-chart.tsx) | Une évolution, et une question que l'on pose en glissant : combien, entre ici et là ? | Mesure, Geste, Clavier |
| [`CohortRetentionChart`](./cohort-retention-chart.tsx) | Combien de clients restent, mois après mois, sans le faux plongeon des périodes inachevées. | Mesure, Clavier |
| [`ForecastChart`](./forecast-chart.tsx) | Ce qui est mesuré, puis ce qui est probable. L'éventail s'ouvre à mesure que l'on sait moins. | Mesure, Pointeur, Clavier |
| [`LineChart`](./line-chart.tsx) | Plusieurs évolutions, nommées au bout de leur ligne. Un bouton les ramène à la même base pour comparer leur allure. | Mesure, Pointeur, Clavier |
| [`SparklineMetric`](./sparkline-metric.tsx) | Un chiffre et d'où il vient : la valeur, l'écart avec la période d'avant, et une courbe que l'on peut relire point par point. | Mesure, Pointeur, Clavier |
| [`UptimeStrip`](./uptime-strip.tsx) | La disponibilité d'un service, jour par jour, avec ce qui reste du droit à l'erreur avant de manquer à sa promesse. | Mesure, Statut, Pointeur, Clavier |

## Faire le point

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`BulletChart`](./bullet-chart.tsx) | Où l'on en est, où l'on voulait être, et si c'est grave. Chaque ligne tient dans la hauteur d'une phrase. | Mesure, Statut |
| [`DataGrid`](./data-grid.tsx) | Un tableau que l'on trie et que l'on additionne : choisir des lignes donne leur somme, comme dans un tableur. | Liste, Mesure, Clavier |
| [`GaugeMeter`](./gauge-meter.tsx) | Une valeur face à ses seuils. Deux repères restent là où elle est allée, comme sur un thermomètre à minima et maxima. | Mesure, Statut |
| [`LiveGlobe`](./live-globe.tsx) | La Terre en points, éclairée comme elle l'est en ce moment, où chaque évènement fait partir une onde. | Canvas, Mesure, Pointeur |
| [`StatStrip`](./stat-strip.tsx) | Les quelques chiffres qui comptent, sur une ligne. Un écart trop petit pour vouloir dire quelque chose s'écrit « stable ». | Mesure, Statut |

Chaque composant a sa fiche dans `<nom>.meta.json` : quand l'employer, quand l'éviter, accessibilité, clavier.
