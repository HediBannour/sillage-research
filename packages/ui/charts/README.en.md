<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Charts & Data

[Français](README.md)

Readable figures on a black background, with no chart library.

## Compare and break down

| Component | What it does | Tags |
|---|---|---|
| [`BarChart`](./bar-chart.tsx) | Columns standing on zero. The one you point at writes its value above itself, the others fade. | Measure, Pointer, Keyboard |
| [`DeltaBarChart`](./delta-bar-chart.tsx) | What changed between two measurements, sorted by size, with the direction that counts as progress. | Measure |
| [`FunnelChart`](./funnel-chart.tsx) | A journey, step by step. Each bar keeps, hatched, what it has just lost, and the largest loss is named. | Measure |
| [`RadarChart`](./radar-chart.tsx) | Two profiles on the same criteria. The shape tells the character, the table beside it gives the figures. | Measure, SVG, Pointer |
| [`SankeyChart`](./sankey-chart.tsx) | What flows from one step to the next. The width of a ribbon is its amount; point at a step to follow its own. | Measure, SVG, Pointer, Keyboard |
| [`ScatterChart`](./scatter-chart.tsx) | Two measurements per point. It isolates the ones no other beats, and says for each of the rest which one does better. | Measure, Pointer, Keyboard |
| [`ShareBar`](./share-bar.tsx) | A whole and its parts, on one bar. To compare them, each part moves down to its own line without changing length. | Measure, Gesture |
| [`SkillBenchmarkChart`](./skill-benchmark-chart.tsx) | The same task with and without a skill: each score starts from its own starting point, setbacks included. | Measure |
| [`SpreadChart`](./spread-chart.tsx) | Every measurement, not their average. You move the accepted limit, and you read how many measurements go past it. | Measure, Gesture, Pointer, Keyboard |
| [`StackedBarChart`](./stacked-bar-chart.tsx) | A total and what it is made of. Isolating a series sets it on the baseline, where it can finally be compared. | Measure, Pointer, Keyboard |

## Follow over time

| Component | What it does | Tags |
|---|---|---|
| [`ActivityHeatmap`](./activity-heatmap.tsx) | A year of activity, one square per day. The intensity follows habits, not the record. | Measure, Pointer, Keyboard |
| [`AreaChart`](./area-chart.tsx) | A trend, and a question you ask by dragging: how much, between here and there? | Measure, Gesture, Keyboard |
| [`CohortRetentionChart`](./cohort-retention-chart.tsx) | How many customers stay, month after month, without the false drop of unfinished periods. | Measure, Keyboard |
| [`ForecastChart`](./forecast-chart.tsx) | What is measured, then what is likely. The fan opens as you know less. | Measure, Pointer, Keyboard |
| [`LineChart`](./line-chart.tsx) | Several trends, named at the end of their line. A button brings them to the same base to compare their pace. | Measure, Pointer, Keyboard |
| [`SparklineMetric`](./sparkline-metric.tsx) | A figure and where it comes from: the value, the difference with the previous period, and a curve you can read point by point. | Measure, Pointer, Keyboard |
| [`UptimeStrip`](./uptime-strip.tsx) | The availability of a service, day by day, with what is left of the right to fail before breaking its promise. | Measure, Status, Pointer, Keyboard |

## Take stock

| Component | What it does | Tags |
|---|---|---|
| [`BulletChart`](./bullet-chart.tsx) | Where you are, where you wanted to be, and whether it matters. Each row fits in the height of a sentence. | Measure, Status |
| [`DataGrid`](./data-grid.tsx) | A table you sort and add up: choosing rows gives their sum, as in a spreadsheet. | List, Measure, Keyboard |
| [`GaugeMeter`](./gauge-meter.tsx) | A value facing its thresholds. Two markers stay where it has been, like on a maximum and minimum thermometer. | Measure, Status |
| [`LiveGlobe`](./live-globe.tsx) | The Earth in dots, lit the way it is right now, where each event sends out a ripple. | Canvas, Measure, Pointer |
| [`StatStrip`](./stat-strip.tsx) | The few figures that matter, on one line. A difference too small to mean anything is written “stable”. | Measure, Status |

Each component has its sheet in `<name>.meta.json`: when to use it, when to avoid it, accessibility, keyboard.
