# Figure captions against what the template draws

A screen for [`LAUNCH.md`](../LAUNCH.md) §6, *every figure read against its caption* (#559).
Each node's `viz.caption`, and its `caption_engineer` where it has one, is read against what
its template actually draws, taken from the template's source. A `flag` is for Ajay to confirm
or dismiss; a follow-up issue rewrites the captions he confirms. Nothing here changes a
caption, a param or a template.

This file covers all six templates, 482 nodes: five templates and 131 nodes from #559, and
`budget-split`'s 351 from #560. Each half has its own entries under **Templates** and its own
verdict section.

## How a caption was judged

Ajay's rules, 22 Nov 2026:

- A figure used as a metaphor is fine if the caption says literally what moves and what it
  stands for.
- Flag a caption only when it claims something the figure can't show: a quantity, a
  direction, a shape, a relationship, or a control that isn't there.
- Judge against what the template actually draws, read from its source, not against how the
  concept usually looks.

Applied as:

- **What is graded is what the caption says the figure shows**: the marks it names (groups,
  rows, curves, humps, the cut) and what it tells the reader to watch as the control moves.
  Background about the concept that points at nothing on screen is prose, and out of scope.
- **A synonym for the control's name is not a flag.** The test is denotation, as
  [`content/schema/README.md`](../../content/schema/README.md) sets it out. A caption that
  names the control's cause but also says what visibly moves passes under the metaphor rule.
- **Every flag was run, not only read.** Each node went through its template's own
  arithmetic (`spectrum.ts`, `losscurve.ts`, `attention.ts`, `threshold.ts`, `routing.ts`,
  `share.ts`, the modules the components draw from) at the control's minimum, at the node's
  value and at the maximum. Every number quoted in a reason comes from those runs.
- **A pass's reason is empty unless the call was close.** A pass marked *Borderline* says what
  nearly made it a flag, so the line drawn here can be checked.

Coverage is checked rather than asserted. This exits 0 only when the rows below are exactly
the nodes using these five templates, each once, each `pass` or `flag`:

```zsh
node web/scripts/audit-coverage.mjs docs/audits/figure-captions.md \
  update-spectrum loss-curve attention-heatmap threshold-sweep router-dispatch
```

## Templates

What each template draws and what each param does. References are `file:line` in
[`web/src/components/viz/`](../../web/src/components/viz/) as of commit `92901db`. Every
component receives the node's `params`, the first of its `param_controls` and its captions
([`VizIsland.astro`](../../web/src/components/VizIsland.astro)), and the control replaces its
param's value as it is dragged.

### `update-spectrum` — `UpdateSpectrum.tsx`, `spectrum.ts`

Two groups of bars side by side, labelled `before` and `after` (UpdateSpectrum.tsx:73-76),
every bar the same violet (UpdateSpectrum.tsx:136). The left group is a seeded, steeply
decaying sequence, sorted largest first and scaled so its tallest bar is 1
(spectrum.ts:83-87). The right group is the same values, each pulled toward the group's mean
by a fraction *t* (spectrum.ts:92-93): the total is preserved, so tall bars fall as short ones
rise, and the order never changes. At *t* = 1 every bar sits at the mean, between about 0.4
and 0.8 of the tallest depending on the seed, and lower with more bars. The header lists
every param (UpdateSpectrum.tsx:66-70).

| param | what it does | where |
|---|---|---|
| `bars` | Bars per group, 2–24, default 8 | spectrum.ts:76, UpdateSpectrum.tsx:59 |
| the control, whatever its name | Sets *t* from its position between `min` and `max`, eased as 1 − (1 − x)², so the first part of a drag moves it most. *t* = 0 at `min`, where the right group equals the left, and 1 at `max`, where it is flat | spectrum.ts:56-62, UpdateSpectrum.tsx:58 |
| anything else | Shown in the header and drawn nowhere | UpdateSpectrum.tsx:55-59 |

The contract is that raising the control flattens the right group (spectrum.ts:8-14). With no
control, *t* is 0 and the groups are identical. What it cannot draw, which is what most flags
below come down to:

- **A bar removed, zeroed, merged, added or highlighted.** The count is fixed by `bars`
  (spectrum.ts:76), every bar keeps a 2% floor (UpdateSpectrum.tsx:132-135), and all are one
  violet.
- **Anything sharper than the left group.** *t* is clamped at 0 (spectrum.ts:77), so the
  control's minimum is the steepest the right group gets.
- **A change on the left.** The left group reads only the seed and `bars` (spectrum.ts:83-87).
- **A total that shrinks or grows, or a level other than the mean.** Flattening preserves the
  total (spectrum.ts:89-93); nothing rises to the tallest bar's height or falls toward zero.

### `loss-curve` — `LossCurve.tsx`, `losscurve.ts`

Loss against training step (LossCurve.tsx:6): a solid line of 120 samples (losscurve.ts:46)
and, when a param calls for one, a dashed counterfactual on the same vertical scale
(LossCurve.tsx:63, 100-117). Under the plot: `step 0`, `dashed = <label>` and the value of
`steps` (LossCurve.tsx:121-125). The header lists every param but `holdout` and `decay`
(LossCurve.tsx:44, 79-84). The solid line starts at 6 and falls fast, then slowly, toward a
floor (losscurve.ts:97, 108-109), with seeded jitter (losscurve.ts:133).

| param | what it does | where |
|---|---|---|
| `steps` | The x-axis's end label, default 1000, and the denominator of the warmup fraction. The line is always 120 samples from start to end, so `steps` relabels the run rather than lengthening it | losscurve.ts:75, 100; LossCurve.tsx:124 |
| `lr` | Descent speed, 1 + 900·`lr`. Above 0.006 the run oscillates and climbs. With no warmup and `lr` above 0.0015 the run opens with a spike of 2.4·`lr`/0.004, gone by 12% of the run | losscurve.ts:49, 108, 116-126 |
| `batch` | Jitter amplitude, 0.35/√`batch`, default 64 | losscurve.ts:99, 133 |
| `params` | The floor, 1.4·`params`^−0.076: a pure power law with no data term. Step 0 stays at 6, so a bigger model lowers the tail and leaves the start where it was | losscurve.ts:96-97 |
| `decay` | Lowers the last stretch, by `decay`·0.28·(6 − floor)·u^2.2, and summons a dashed `flat rate` run without it | losscurve.ts:112, 153-155 |
| `warmup` | Steps of ramp, inside which the loss sits up to 0.5 higher instead of spiking; summons a dashed `no warmup` run | losscurve.ts:100, 127-131, 156-158 |
| `holdout` | Summons a dashed `held-out` line: the solid line plus `holdout`·2.6·(u − 0.32)^1.7 once 32% of the run has passed. It is never below the solid line, and its gap depends on nothing but `holdout` and the step | losscurve.ts:145-152 |

Any other key is dropped (losscurve.ts:73-83). There is one dashed line at most: `holdout`
wins over `decay`, which wins over `warmup` (losscurve.ts:145-158). What it cannot draw: a
held-out line that crosses the solid one, or whose gap closes or answers to anything but
`holdout` and the step; a floor that stops falling as `params` grows; any x-axis but the
run's own steps. The `no warmup` line can cross the solid one and meet it again, since the
ramp opens higher than an unwarmed run once its spike is gone.

### `attention-heatmap` — `AttentionHeatmap.tsx`, `attention.ts`

A grid of query rows against key columns, `query ↓` and `key →`
(AttentionHeatmap.tsx:114-117). Each row is a softmax and sums to one (attention.ts:124-129).
A cell's opacity is its weight divided by the brightest cell in the frame, floored at 0.06
(AttentionHeatmap.tsx:106), so the brightest cell is full violet whatever its weight. A masked
cell is an outline rather than a dark fill, "cannot see" rather than "looked and found
nothing" (AttentionHeatmap.tsx:102-108). The header hides `lookahead`, `keys`, `decay` and
`sink` (AttentionHeatmap.tsx:42).

Before the softmax every cell's score is seeded noise in [0, 2) (attention.ts:118). There is no
content in it, no diagonal, no alignment and no match, beyond the two terms below.

| param | what it does | where |
|---|---|---|
| `tokens` | Rows, 2–24, default 8 | attention.ts:76 |
| `keys` | Columns, 2–24, default `tokens` | attention.ts:79 |
| `lookahead` | How far ahead of itself a row may read: cell (i, j) is masked when j > i + `lookahead`. 0 draws the causal triangle; absent means 64, unmasked. Keys behind a row are never masked, at any value | attention.ts:81, 112 |
| `heads` | Which head is drawn, always the last, and how sharply: scores are scaled by 1 + log₂ `heads`. Also sets that head's slope under `decay` | attention.ts:82, 98-103 |
| `decay` | A penalty of slope·(i − j) on keys **behind** the row only; the diagonal and keys ahead are never penalised. With one head the slope is `decay` | attention.ts:83, 99, 119 |
| `sink` | Adds 6·`sink` to column 0 in every row. Column 0 is the first key, not an extra one | attention.ts:84, 120 |

What it cannot draw: a bright diagonal in an unmasked grid, since `decay` leaves the diagonal
and every key ahead of it unpenalised, which is why nodes wanting one set `lookahead: 0` and
mask the upper triangle; locality centred on a cell, since the penalty is one-sided; a
particular match in a row, since scores are noise; an absolute weight, since brightness is
rescaled to each frame's brightest cell, so dragging in more keys does not dim the grid.
Within one frame a row sharing its weight among more keys does look dimmer, which is why a
causal grid's first row is always the brightest.

### `threshold-sweep` — `ThresholdSweep.tsx`, `threshold.ts`

Two overlapping humps on one unlabelled axis: the population that should be flagged in violet
at 85%, the one that should not at 40% (ThresholdSweep.tsx:90-94), and a vertical cut
(ThresholdSweep.tsx:95-103). Everything right of the cut is flagged; under the axis,
`let through · cut · flagged` (threshold.ts:121-128, ThresholdSweep.tsx:106-110). Under the
figure, three counts out of 1,000 (threshold.ts:26), caught, false alarms and missed, and
precision as a percentage (ThresholdSweep.tsx:116-119). Recall and the total are only in
the screen-reader line (threshold.ts:157-163).

| param | what it does | where |
|---|---|---|
| `separation` | Where the should-be-flagged hump sits, in spreads; the other sits at 0. 0–6, default 2. In axis units it moves only that hump, so false alarms do not change with it. On screen the axis stretches with it, so the other hump narrows and slides left, and the cut slides with it | threshold.ts:74, 103-110 |
| `threshold` | Where the cut falls on the same axis, −3 to 9, default 1 | threshold.ts:75, 125-128 |
| `base_rate` | Share that should be flagged, 0.001–1, default 0.5. Both humps are scaled together by it, so a rare population draws small | threshold.ts:76, 111-118 |

The axis runs from −3 to `separation` + 3 (threshold.ts:103-105). The contract is that raising
the threshold flags fewer of both populations (threshold.ts:10-13). What it cannot draw: the
population to be flagged anywhere but the right-hand hump, on the flagged side; a change in
how many should be flagged except through `base_rate`.

### `router-dispatch` — `RouterDispatch.tsx`, `routing.ts`

Six fixed tokens, "the protein folds into a helix" (routing.ts:12), routed across experts. At
Intuition and Math depth, a token × expert grid: first choice solid, later choices fading
(routing.ts:170-173), unchosen cells outlined and dropped ones dashed
(RouterDispatch.tsx:263-281), with a `load` row underneath (RouterDispatch.tsx:149-154) and
device bands `D1…` when `devices` is above 1 (RouterDispatch.tsx:123-136). At Engineer depth,
one bar per expert, accepted load over capacity (RouterDispatch.tsx:168-191). Router scores
are seeded per concept and independent of `top_k` (routing.ts:72-75), so raising it only
adds chosen cells. A chosen cell can still switch between kept and dropped, because capacity
grows with `top_k` and tokens are served in order (routing.ts:97, 110-123).

| param | what it does | where |
|---|---|---|
| `experts` | Columns, default 8 | RouterDispatch.tsx:55, routing.ts:88 |
| `top_k` | Experts per token, default 2, clamped to 1…`experts` | RouterDispatch.tsx:56, routing.ts:89 |
| `capacity_factor` | Each expert accepts ⌈factor · tokens · `top_k` / `experts`⌉ assignments; tokens arriving at a full expert are dropped, in token order | RouterDispatch.tsx:57, routing.ts:97, 110-123 |
| `devices` | Groups the expert columns into device bands and changes no routing | RouterDispatch.tsx:90-91, 123-136 |

### `budget-split` — `BudgetSplit.tsx`, `share.ts`

One stacked bar, a whole divided in two (BudgetSplit.tsx:6-12). The left segment, solid
violet, is the part; the right, the same violet at 45%, is the rest (BudgetSplit.tsx:70-75).
The part's width is part / (part + `share_rest`) as a whole percent (share.ts:29-39,
BudgetSplit.tsx:52-57), so the bar reads 100% only once the part is 199 times the rest. Under
the bar, `<control> · N%` on the left and `rest · (100 − N)%` on the right
(BudgetSplit.tsx:55-56, 78-83). The left label is the control's name with underscores as
hyphens (BudgetSplit.tsx:33) and the right one is always `rest`, so only the caption can say
what the rest stands for ([ADR-0007](../adr/0007-budget-split-primitive.md)). The header
lists every param but `share_rest` (BudgetSplit.tsx:60, 66). The bar is the same at every
depth; `caption_engineer`, which one node has, only swaps the caption
(BudgetSplit.tsx:89-100).

| param | what it does | where |
|---|---|---|
| the control, whatever its name | Is the part. The slider's value goes straight in, so the part is that value in `share_rest`'s units and the share is value / (value + `share_rest`). All 351 nodes have exactly one | BudgetSplit.tsx:45-53, share.ts:29-33 |
| `share_rest` | The rest, a constant: nothing moves it. Not shown in the header | share.ts:29-33, BudgetSplit.tsx:53, 60 |
| `part` | The part when a node has no control, which none here lacks | BudgetSplit.tsx:52 |
| anything else | Shown in the header and drawn nowhere: `d_model` on three nodes, `heads` on one | BudgetSplit.tsx:60, 66 |

The contract is that raising the control raises the part's share, saturating rather than
marching to 100% (share.ts:7-11). What it cannot draw, which is what most flags below come
down to:

- **A rest that changes.** `share_rest` is a constant, so whatever the part gains is added to
  the whole rather than taken from the rest. A fixed whole re-divided, k of N against N − k,
  is drawn as k against a constant, and the part reaches the whole only by rounding. On
  screen the rest's segment still narrows as the part grows; rounding to a whole percent
  (share.ts:37-39) can hold it still for a run of steps, never across the range.
- **A rest of one when `share_rest` is more.** Whatever `share_rest` holds is the rest's size
  in the part's units, whatever the caption calls it.
- **A part inside the rest.** The two are drawn side by side, so a part as large as the thing
  containing it fills half the bar.
- **Any curve but part / (part + rest).** Not linear, not a square root, not exponential, and
  no cliff or peak. From a slider starting at zero the share rises fastest at the left and
  slows all the way. The only plateaus are rounding's: where the share moves less than half
  a point a step, the bar can read the same whole percent for many steps (share.ts:37-39).
- **A second quantity.** One bar, two segments and two percentages: no cost, metric, total,
  line or second model.

## Verdicts — five smaller templates (#559)

**131 nodes: 131 pass, 0 flag.** The 36 flags were confirmed on #567 and their captions rewritten in #596; each such row now reads `rewritten (#567)`.

Within each template, flags come first and then passes, each in alphabetical order.

### `update-spectrum` — 51 nodes: 51 pass, 0 flag

| id | template | verdict | reason |
|---|---|---|---|
| adam | update-spectrum | pass | |
| autoregressive-decoding | update-spectrum | pass | |
| backpropagation | update-spectrum | pass | rewritten (#567): the right group flattens as depth rises (spectrum.ts:93), read as the output's shape washing out on the way back; nothing claims the signal shrinks. |
| bayesian-neural-network | update-spectrum | pass | |
| beam-search | update-spectrum | pass | rewritten (#567): the right group evens out as the beam widens (spectrum.ts:93), read as the search spread over more candidates; nothing is pruned or kept alive on screen. |
| byte-pair-encoding | update-spectrum | pass | rewritten (#567): the right group evens out as merges rise (spectrum.ts:93), read as symbol frequencies evening out; no bar fuses with another. |
| calibration | update-spectrum | pass | |
| conditional-computation | update-spectrum | pass | |
| contrastive-learning | update-spectrum | pass | Borderline: "positives against negatives" reads as a name for the two groups, which are labelled before and after (UpdateSpectrum.tsx:74-75). Read as describing the scores inside a group, highest first, it fits what is drawn. |
| cross-entropy-loss | update-spectrum | pass | Borderline: the groups are labelled before and after (UpdateSpectrum.tsx:74-75) and the caption names them prediction and target. Read as left = target and right = prediction, everything it asks the reader to watch is drawn, the loss through the top bar's height. |
| data-mixing | update-spectrum | pass | |
| determinism-and-reproducibility | update-spectrum | pass | rewritten (#567): the bars are how often runs land on each outcome, and the right group flattens as nondeterminism rises (spectrum.ts:93); the left is no longer called one outcome. |
| dropout | update-spectrum | pass | rewritten (#567): the bars are how much the network leans on each unit, and the right group evens out as the rate rises (spectrum.ts:93); no unit is dropped on screen. |
| entropy | update-spectrum | pass | |
| feature-attribution | update-spectrum | pass | |
| gradient-clipping | update-spectrum | pass | rewritten (#567): the bars are each batch's share of the update, so the outliers' share falls as the small ones' rises (spectrum.ts:89-93); nothing passes through untouched. |
| knowledge-distillation | update-spectrum | pass | rewritten (#567): the right group flattens and its small bars rise as the control goes up (spectrum.ts:56-62, 93); the claim about temperature one, the control's maximum, is gone. |
| label-smoothing | update-spectrum | pass | |
| language-imbalance | update-spectrum | pass | |
| layer-normalization | update-spectrum | pass | rewritten (#567): the right group, after normalization, is the one that moves, pulled level as `spread` rises (spectrum.ts:93); the left never moves and is no longer said to. |
| llm-as-judge | update-spectrum | pass | rewritten (#567): eight answers' scores (the default `bars`, UpdateSpectrum.tsx:59) and the right group evening out as swaps rise (spectrum.ts:93); no order-specific pair is promised. |
| logistic-regression | update-spectrum | pass | |
| low-rank-factorization | update-spectrum | pass | Borderline: the right group is called truncated, but the caption itself says it flattens, which is what is drawn (spectrum.ts:93). Truncation proper, the small singular values dropped, is not something this template can show. |
| matrix-factorization | update-spectrum | pass | Borderline: the right group is called truncated, but the caption itself says it flattens, which is what is drawn (spectrum.ts:93). Truncation proper, the small singular values dropped, is not something this template can show. |
| momentum | update-spectrum | pass | |
| muon-optimizer | update-spectrum | pass | rewritten (#567): the spectrum flattens toward its mean (spectrum.ts:89-93), not toward one. |
| nucleus-sampling | update-spectrum | pass | rewritten (#567): from the default p of 0.9, where the right group is nearly flat, dragging p down steepens it back to the left group's shape, reached at the minimum (spectrum.ts:56-62, 93); no nucleus is highlighted and no tail cut. |
| oversmoothing | update-spectrum | pass | |
| positional-encoding | update-spectrum | pass | rewritten (#567): eight bands, the count `bars` fixes (spectrum.ts:76), and the right group levelling as the control rises, flat at its maximum (spectrum.ts:56-62, 93); no band is added. |
| probabilistic-forecasting | update-spectrum | pass | |
| proximal-policy-optimization | update-spectrum | pass | rewritten (#567): the bars are each token's share of the update, so the largest lose share as the rest gain it (spectrum.ts:89-93); no band, and nothing passes through. |
| quantization | update-spectrum | pass | |
| residual-connection | update-spectrum | pass | rewritten (#567): the right group, with the residual path, is the one that moves, levelling as depth rises against the fixed left (spectrum.ts:83-93). |
| rmsnorm | update-spectrum | pass | rewritten (#567): the right group, after rescaling, is pulled level as the control rises (spectrum.ts:93); the input group is no longer said to move. |
| rotary-position-embedding | update-spectrum | pass | rewritten (#567): the right group's rates converge toward their mean as the control rises (spectrum.ts:93), leaving fewer distinct scales; the control is no longer called a count. |
| sampling-temperature | update-spectrum | pass | |
| score-matching | update-spectrum | pass | |
| seasonality | update-spectrum | pass | |
| sharpness | update-spectrum | pass | |
| sim-to-real | update-spectrum | pass | |
| softmax | update-spectrum | pass | rewritten (#567): only the flattening as temperature rises, order kept (spectrum.ts:93); the collapse onto the argmax, sharper than the left group, is gone. |
| sparse-autoencoder | update-spectrum | pass | |
| sparse-retrieval | update-spectrum | pass | |
| spectrogram | update-spectrum | pass | |
| text-to-speech | update-spectrum | pass | |
| tokenization | update-spectrum | pass | rewritten (#567): the bars are each word's share of a sentence's tokens, and the right group evens out as the vocabulary grows (spectrum.ts:89-93); no sequence is said to shorten. |
| top-k-sampling | update-spectrum | pass | rewritten (#567): the right group flattens as k rises (spectrum.ts:56-62, 93), read as more tokens sharing the picks; no tail disappears. |
| value-function | update-spectrum | pass | |
| vector-quantization | update-spectrum | pass | |
| weight-decay | update-spectrum | pass | |
| weight-initialization | update-spectrum | pass | |

### `loss-curve` — 33 nodes: 33 pass, 0 flag

| id | template | verdict | reason |
|---|---|---|---|
| compute-optimal-training | loss-curve | pass | |
| data-scaling-laws | loss-curve | pass | rewritten (#567): keeps the falling floor and the shrinking gain per doubling, the run's end dropping 0.079 for the first doubling of `params` and 0.05 from 20 to 40 (losscurve.ts:96); the data-constraint explanation is gone. |
| diffusion-model | loss-curve | pass | |
| direct-preference-optimization | loss-curve | pass | |
| distribution-shift | loss-curve | pass | |
| dp-sgd | loss-curve | pass | |
| early-stopping | loss-curve | pass | rewritten (#567): points to the held-out line's own minimum, at 81% of the run at the default `holdout` and 48% at the maximum, instead of a crossing the lines never make (losscurve.ts:148-151). |
| edge-of-stability | loss-curve | pass | |
| emergent-abilities | loss-curve | pass | |
| gradient-boosting | loss-curve | pass | |
| gradient-descent | loss-curve | pass | |
| imitation-learning | loss-curve | pass | |
| learning-rate | loss-curve | pass | |
| learning-rate-schedule | loss-curve | pass | |
| loss-function | loss-curve | pass | |
| manipulation | loss-curve | pass | |
| membership-inference | loss-curve | pass | |
| neighborhood-sampling | loss-curve | pass | |
| overfitting | loss-curve | pass | |
| perplexity | loss-curve | pass | |
| pretraining | loss-curve | pass | |
| probing-classifier | loss-curve | pass | rewritten (#567): both lines fall together as capacity rises and the gap between them holds, 0.405 at the end from `params` 0.05 to 40 (losscurve.ts:145-152). |
| quantization-aware-training | loss-curve | pass | rewritten (#567): the dashed line pulls away once 32% of the run has passed (losscurve.ts:148-151) and is never said to come back. |
| regularization | loss-curve | pass | |
| rlhf | loss-curve | pass | |
| robustness-accuracy-tradeoff | loss-curve | pass | |
| sampling-steps | loss-curve | pass | rewritten (#567): the floor drops a little less each doubling, 0.079 for the first and 0.05 from 20 to 40 (losscurve.ts:96), and the caption says the x-axis is training steps, not sampling steps. |
| scaling-laws | loss-curve | pass | Borderline: step 0 stays at 6 for every `params` (losscurve.ts:97, 109), so "the whole curve" pivots on its first point rather than shifting, though everything after it does move down. |
| shortcut-learning | loss-curve | pass | |
| stochastic-gradient-descent | loss-curve | pass | Borderline: "while each step costs more" is not drawn, since `batch` only sets the jitter (losscurve.ts:99), but what the caption asks the reader to watch, the trajectory smoothing, is. |
| time-series-forecasting | loss-curve | pass | |
| vision-transformer | loss-curve | pass | |
| warmup | loss-curve | pass | |

### `attention-heatmap` — 23 nodes: 23 pass, 0 flag

| id | template | verdict | reason |
|---|---|---|---|
| alibi | attention-heatmap | pass | |
| attention | attention-heatmap | pass | |
| attention-sink | attention-heatmap | pass | |
| automatic-speech-recognition | attention-heatmap | pass | |
| causal-discovery | attention-heatmap | pass | Borderline: what grows on screen is the n×n grid; the space of candidate graphs, and the data it outgrows, are context the caption adds rather than marks it points at. |
| causal-masking | attention-heatmap | pass | |
| clip | attention-heatmap | pass | rewritten (#567): the outlined upper triangle is named as negatives too, not drawn (AttentionHeatmap.tsx:102-108); the diagonal is every row's brightest cell at 4, 8 and 16. |
| cross-attention | attention-heatmap | pass | |
| dense-retrieval | attention-heatmap | pass | rewritten (#567): the outlined upper triangle is named as negatives too, not drawn (AttentionHeatmap.tsx:102-108); the diagonal is every row's brightest cell at 4, 8 and 16. |
| dilated-convolution | attention-heatmap | pass | |
| dynamic-programming-inference | attention-heatmap | pass | Borderline: each row draws one cell per state (attention.ts:79), so the table widens linearly; the square of the states is the work behind each row, which the caption gives as context, not as something on screen. |
| graph-attention | attention-heatmap | pass | rewritten (#567): dragging adds columns and each row still sums to one (attention.ts:124-129); no dimming is promised, since brightness is rescaled per frame (AttentionHeatmap.tsx:106). |
| graph-transformer | attention-heatmap | pass | rewritten (#567): no extra node; the first column brightens in every row as `sink` rises, from 8% of each row's weight at 0 to 94% at the maximum (attention.ts:120), in a grid with nothing masked. |
| hidden-markov-model | attention-heatmap | pass | rewritten (#567): every key behind a row is always visible and the lookahead unmasks keys ahead of it (attention.ts:112), read as filtering at zero and fixed-lag smoothing above it; at 1 every row but the last sees one step ahead. |
| induction-head | attention-heatmap | pass | rewritten (#567): each row collapses onto its own diagonal cell, 92% of its weight at the top of the range (attention.ts:119), not onto the token before it. |
| long-range-dependency | attention-heatmap | pass | |
| masked-language-modeling | attention-heatmap | pass | |
| multi-head-attention | attention-heatmap | pass | |
| optical-flow | attention-heatmap | pass | rewritten (#567): rows shaded by match with no single bright cell promised, and dragging adds one candidate column per step (attention.ts:79); the quadratic cost claim is gone. |
| query-key-value | attention-heatmap | pass | |
| receptive-field | attention-heatmap | pass | rewritten (#567): each row's weight drains from the keys left of it, 47% to 2% across the range (attention.ts:119); no centre is promised. |
| self-attention | attention-heatmap | pass | |
| streaming-asr | attention-heatmap | pass | |

### `threshold-sweep` — 22 nodes: 22 pass, 0 flag

| id | template | verdict | reason |
|---|---|---|---|
| canary-rollout | threshold-sweep | pass | |
| dangerous-capability-evaluation | threshold-sweep | pass | Borderline: the slider reads `separation` and the caption says "elicitation effort", the cause rather than the quantity in content/schema/README.md's terms, but it also says what moves ("watch them separate"), which the metaphor rule allows. |
| early-exit | threshold-sweep | pass | |
| execution-verification | threshold-sweep | pass | Borderline: "no threshold helps, because a test has none" sits beside a drawn cut, but at `separation` 0 every cut gives precision equal to the base rate, 35% (threshold.ts:107-110, 141), so the claim holds for what is drawn. |
| fairness-criteria | threshold-sweep | pass | Borderline: the two rates conditioned on the truth are not displayed, since the grid shows caught, false alarms, missed and precision (ThresholdSweep.tsx:116-119), but with both populations fixed, caught and false alarms move in proportion to them. |
| guardrail | threshold-sweep | pass | |
| hallucination | threshold-sweep | pass | Borderline: the template always draws the population to be flagged as the right-hand, higher-scoring hump (threshold.ts:107-110), so with confidence as the axis the false statements sit at the more confident end. The caption never says which end, so the figure misleads without the caption claiming anything it cannot show. |
| impossibility-result | threshold-sweep | pass | |
| membership-in-training-data | threshold-sweep | pass | Borderline: the template always draws the population to be flagged as the right-hand, higher-scoring hump (threshold.ts:107-110), so with surprise as the axis the training documents sit at the more surprising end. The caption never says which end, so the figure misleads without the caption claiming anything it cannot show. |
| model-routing | threshold-sweep | pass | |
| needle-in-a-haystack | threshold-sweep | pass | rewritten (#567): keeps the humps pulling apart and drops the task becoming trivial; the axis is now the model's score, not a second name for the control. |
| online-experiment | threshold-sweep | pass | |
| online-learning | threshold-sweep | pass | |
| out-of-distribution-detection | threshold-sweep | pass | |
| output-watermarking | threshold-sweep | pass | |
| precision-and-recall | threshold-sweep | pass | |
| refusal | threshold-sweep | pass | rewritten (#567): everything right of the cut is refused, and raising the threshold makes both refusal counts fall together, caught 150 to 3 and false alarms 823 to 1 across the slider (threshold.ts:125-126). |
| selective-prediction | threshold-sweep | pass | rewritten (#567): the axis is now how unsure the model is, so the mistakes are the right-hand hump and everything right of the cut goes to a person; dragging the cut right lowers false alarms (838 to 2) and mistakes caught (150 to 8), and no cut on the slider brings false alarms plus misses below 113. |
| semantic-cache | threshold-sweep | pass | |
| semi-supervised-learning | threshold-sweep | pass | rewritten (#567): the pseudo-labels kept are right of the cut, the side labelled `flagged` (ThresholdSweep.tsx:106-110); raising the threshold drops wrong ones kept from 484 to 1 as the usable pool falls from 498 to 6. |
| silent-failure | threshold-sweep | pass | |
| verifier-model | threshold-sweep | pass | Borderline: most of what is accepted is wrong at the left, as claimed (precision 5%), but also at the right, because in axis units `separation` moves only the correct-answer hump (threshold.ts:107-110), so false alarms stay at 194 and precision never passes 20%. |

### `router-dispatch` — 2 nodes: 2 pass, 0 flag

| id | template | verdict | reason |
|---|---|---|---|
| expert-parallelism | router-dispatch | pass | |
| mixture-of-experts | router-dispatch | pass | |

## Verdicts — `budget-split` (#560)

**351 nodes: 351 pass, 0 flag.** The 48 flags were confirmed on #567, as were 3 passes a 10-pass spot check found to share their pattern (`fill-in-the-middle`, `message-passing`, `red-teaming`); #597 rewrote those 51 captions and 32 more that a sweep of every other row found making the same claim, a fixed rest said to shrink or close, or a part said to take the whole. Each such row now reads `rewritten (#567)`.

Coverage for this half is checked the same way:

```zsh
node web/scripts/audit-coverage.mjs docs/audits/figure-captions.md budget-split
```

How the rules above were applied to this template, so the line can be checked:

- **"The single X" is one X.** A caption that sets the part against "the single query",
  "the one that ships" or "the load itself", in the part's own units, says the rest is one.
  Sixteen nodes set `share_rest` to between 4 and 20, so at the default the bar shows the
  part at 13–50% where the caption's own units give 75–89%. [`PLAN.md`](../PLAN.md) §8
  records this class: units overclaimed in a caption.
- **How much of the bar a segment takes is read at the top of the slider.** "Everything",
  "crowd out", "swallow", "eat" and the like pass when the rest is 10% or less at the
  control's maximum, are borderline at 11–14%, and are flagged at 15% or more. "Take the run"
  and "take over" mean passing half. A verb for what the system does, "stop learning",
  "stop waiting", is read as a metaphor for the share and not held to a number.
- **A control named by its cause is a borderline pass**, as in #559, when the caption also
  says what visibly moves and the cause would move the part. Each of those rows says what the
  slider actually is. A cause that would move the rest, which the template holds fixed, is a
  flag.
- **A whole the default implies is not a claim.** Where the default sums to a round whole,
  200 + 9,800 = 10,000, and the slider runs to it, the bar shows about half where the whole
  would be full. If the caption names no such whole the row is a borderline pass, as #559's
  `hallucination` was: the figure misleads without the caption claiming anything. A caption
  that names the rest as the whole containing the part does claim it, and is flagged.
- **A growth law is graded when its variable is the control**, or when the reader is told to
  watch that shape. A law in something with no control, duration, population, stride, is
  context.
- **An undrawn quantity said to hold still** is a flag when the reader is told to watch it,
  and a borderline pass when it is an aside.
- **Every percentage in a reason is `percent(split(value, share_rest))`**, the whole percent
  the bar draws, at the control's minimum, the node's value, its maximum, or a value the
  caption names, at slider positions the step can reach.

Flags by kind, as #560 raised them, all since rewritten:

| kind | flags | nodes |
|---|---|---|
| "The single X", drawn as several | 16 | `action-chunking`, `autotuning`, `deduplication`, `few-shot-learning`, `flow-matching`, `gradient-leakage`, `hierarchical-rl`, `implicit-feedback`, `meta-learning`, `process-supervision`, `script-and-orthography`, `self-consistency`, `self-play`, `streaming-synthesis`, `tiling`, `weight-averaging` |
| An end state the bar cannot reach | 8 | `aleatoric-uncertainty`, `context-window`, `decision-tree`, `hybrid-search`, `kernel-fusion`, `loss-spike`, `patch-embedding`, `speech-representation-learning` |
| A shape the share cannot take | 7 | `elo-rating`, `feature-pyramid`, `multilingual-model`, `principal-component-analysis`, `rollback`, `search-over-thoughts`, `sparsity-hardware` |
| A mark that is not drawn, or one said to hold still that moves | 6 | `benchmark-contamination`, `convolutional-network`, `energy-cost-of-inference`, `image-generation-evaluation`, `merge-vs-ensemble`, `sequence-labelling` |
| A part drawn beside the whole that contains it | 4 | `flash-attention`, `lottery-ticket-hypothesis`, `manifold-hypothesis`, `numerical-stability` |
| A number the bar disagrees with | 3 | `agentic-coding`, `feed-forward-network`, `transformer-block` |
| A direction the template reverses | 3 | `certified-robustness`, `gradient-accumulation`, `variational-autoencoder` |
| A control that is not there, acting on the fixed rest | 1 | `beam-search-tradeoffs` |

66 of the passes carry a *Borderline* note, and 13 rewritten rows note what the rules above call borderline, a slider named by its cause or a whole the default implies. Rows are in alphabetical order.

| id | template | verdict | reason |
|---|---|---|---|
| ablation | budget-split | pass | Borderline: there is no component control to double the untried set or grow the tried set by one; the slider adds untried combinations in steps of 20 and the tried set stays at 20 (share.ts:29-33). Coverage collapsing is drawn. |
| accelerator-utilization | budget-split | pass |  |
| action-chunking | budget-split | pass | rewritten (#567): the rest is now a fixed six for scale, not one decision; the chunk's share runs 50% at the default 6 to 94% at 96 (share.ts:29-33). |
| activation-checkpointing | budget-split | pass | Borderline: the default, 6 kept against 30 recomputed, is a 36-layer stack, yet at the slider's 36, every layer kept, the bar still shows 45% recomputed, because the rest is held fixed (share.ts:29-33). The caption names no layer count, so the figure misleads without the caption claiming anything it cannot show. |
| activation-function | budget-split | pass |  |
| activation-patching | budget-split | pass |  |
| activation-steering | budget-split | pass |  |
| active-learning | budget-split | pass |  |
| actor-critic | budget-split | pass |  |
| adamw | budget-split | pass |  |
| adaptive-computation | budget-split | pass |  |
| advantage-estimation | budget-split | pass | Borderline: the bias "traded for" the variance is the fixed rest, 40, so nothing is traded on screen, and the bar has no total for "neither endpoint minimises the total" to point at (share.ts:29-33). What it asks the reader to watch, variance dominating, is drawn. |
| adversarial-example | budget-split | pass |  |
| adversarial-training | budget-split | pass |  |
| agent-evaluation | budget-split | pass |  |
| agent-memory | budget-split | pass | rewritten (#567): the working space is no longer said to disappear; its 2,000 tokens are fixed, and their share falls from 50% at the default to 6% at 30,000 (share.ts:29-33). |
| agentic-coding | budget-split | pass | rewritten (#567): the slider is named as the failures, with task length as their cause, and the unreachable tenth is gone; failure runs 17% at the default 8 to 86% at 240 against a fixed 40 (share.ts:29-33). |
| aleatoric-uncertainty | budget-split | pass | rewritten (#567): "swallow the rest" is now "come to dominate"; label noise passes half at 42 and holds 75% at 120 (share.ts:29-33). |
| annotation-quality | budget-split | pass |  |
| any-to-any-model | budget-split | pass | Borderline: the quadratic attention cost the caption says comes with the image tokens is not drawn. The bar splits tokens (share.ts:29-33), not attention cost, which would grow with their square, and the token share is what it asks the reader to watch. |
| approximate-nearest-neighbor | budget-split | pass | Borderline: the default, 200 examined against 9,800 never looked at, is a collection of 10,000, yet at the slider's 10,000 the bar still shows 51% examined, because the rest is held fixed (share.ts:29-33). The caption names no collection size, so the figure misleads without the caption claiming anything it cannot show. |
| arithmetic-intensity | budget-split | pass |  |
| audio-generation | budget-split | pass |  |
| audio-visual-learning | budget-split | pass | rewritten (#567): the useful hours are fixed at 30, so it is their share that shrinks, 60% at the default to 7% at 400 (share.ts:29-33). |
| autoencoder | budget-split | pass |  |
| autotuning | budget-split | pass | rewritten (#567): the rest is now a fixed eight for scale, not the one that ships; the measured share runs 50% at 8 to 94% at 128 (share.ts:29-33). |
| backdoor-attack | budget-split | pass | Borderline: "clean accuracy does not move anywhere along this bar" is about a quantity that is not drawn, and the one clean thing on screen, the examples without the trigger, narrows from 87% at the default to 11% at the top (share.ts:29-33). What it asks the reader to watch, the backdoor taking hold, is drawn. |
| batch-inference | budget-split | pass |  |
| batch-normalization | budget-split | pass |  |
| batch-size | budget-split | pass | Borderline: throughput is not on screen. What is, the batch's share of the step, rises and slows as the batch grows (share.ts:7-11), which is the diminishing return the caption pairs it with. |
| bayesian-inference | budget-split | pass |  |
| beam-search-tradeoffs | budget-split | pass | rewritten (#567): the slider is named as the model errors it is, and no beam is said to move anything on screen; model error runs 11% at the default 5 to 86% at 240 against a fixed 40 (share.ts:29-33). |
| bellman-equation | budget-split | pass |  |
| benchmark-contamination | budget-split | pass | rewritten (#567): no second model or gap closing; memorisation runs 10% at the default 10 to 36% at 50 against a fixed 90 (share.ts:29-33). |
| bias-mitigation | budget-split | pass | Borderline: "it can never be zero" sits beside a slider whose left end, 0, draws 0% given up (share.ts:29-33); read as true of any binding constraint, it describes the concept rather than a position on the bar. The cost climbing is drawn. |
| bias-variance-tradeoff | budget-split | pass |  |
| candidate-generation | budget-split | pass |  |
| carbon-accounting | budget-split | pass | Borderline: from the default 20 to the top, 400, the run's emissions grow twentyfold, but the bar draws their share against the fixed energy, which rises from 40% to 93% (share.ts:29-33). Read as the emissions segment widening, the multiplying is drawn. |
| catastrophic-forgetting | budget-split | pass |  |
| causal-inference | budget-split | pass |  |
| certified-robustness | budget-split | pass | rewritten (#567): the rest is now a fixed eighteen for scale, not the accuracy given up, so nothing that should grow is drawn shrinking; the radius runs 25% at the default 6 to 91% at 192 (share.ts:29-33). |
| chain-of-thought | budget-split | pass |  |
| checkpointing-strategy | budget-split | pass | Borderline: the slider is `checkpoint_minutes`, the minutes an hour spent writing, rather than the frequency the caption names. The write taking the run is drawn, though only just: 60% at the top. |
| chunking | budget-split | pass | Borderline: the caption's "rest of a chunk" is the left, solid segment, labelled `filler-tokens`, while the template labels the right segment, the answering span, `rest` (BudgetSplit.tsx:55-56, 78-83). The word points at opposite sides in the caption and on the bar. |
| classifier-free-guidance | budget-split | pass | Borderline: the slider is `beyond_conditional`, the extrapolation, which is the guidance scale minus one, so a reader taking its value for the scale is off by one. What it asks the reader to watch, the extrapolation becoming most of the move, is drawn. |
| code-generation | budget-split | pass | Borderline: the slider sets the extra problems solved, not the sample budget the caption names, so the saturation on screen is the share's own curve (share.ts:7-11) rather than solves levelling off as samples grow. The share does slow as claimed. |
| code-search | budget-split | pass |  |
| code-switching | budget-split | pass |  |
| cold-start | budget-split | pass |  |
| collaborative-filtering | budget-split | pass | rewritten (#567): the matrix no longer fills; observed pairs run 8% at the default 4 to 84% at 256 against the fixed 48 (share.ts:29-33). |
| collective-communication | budget-split | pass | Borderline: the slider is `peers`, the ring size less one, so a reader taking its value for the ring size is off by one. Saturating just below the whole is drawn, 98% at the top. |
| compilation-cache | budget-split | pass |  |
| compression-quality-tradeoff | budget-split | pass |  |
| computer-use | budget-split | pass |  |
| conditional-random-field | budget-split | pass |  |
| conformal-prediction | budget-split | pass | Borderline: the slider is `extra_labels`, the set size coverage buys, rather than the coverage demand the caption names. The hedge swamping the answer is drawn, 93% at the top. |
| confounding | budget-split | pass |  |
| connectionist-temporal-classification | budget-split | pass |  |
| constitutional-ai | budget-split | pass |  |
| constrained-decoding | budget-split | pass | Borderline: the default, 400 legal against 31,600 masked, is a 32,000-token vocabulary, yet at the top of the slider the bar still shows half masked, because the rest is held fixed (share.ts:29-33). The caption names no vocabulary size, so the figure misleads without the caption claiming anything it cannot show. |
| contact-dynamics | budget-split | pass |  |
| context-compression | budget-split | pass |  |
| context-window | budget-split | pass | rewritten (#567): "crowd everything else out" is now "come to dominate"; usage runs 48% at the default 1,024 to 79% at 4,096 against a fixed 1,096 (share.ts:29-33). |
| continual-learning | budget-split | pass |  |
| continuous-batching | budget-split | pass |  |
| convexity | budget-split | pass |  |
| convolutional-network | budget-split | pass | rewritten (#567): it is the convolution's count, not its bar, that is said not to move, which share_rest holds; the slider is the dense count, named by its cause, resolution, beside what visibly moves; the dense share runs 33% at 6 to 91% at 120 (share.ts:29-33). |
| counterfactual | budget-split | pass |  |
| credit-assignment | budget-split | pass | Borderline: the slider and the solid segment are labelled `trajectory_length`, the whole trajectory, while the caption makes that segment only the decisions too far back for the reward to reach. The share it asks the reader to watch, the unattributable part taking over, is drawn. |
| cross-lingual-transfer | budget-split | pass | rewritten (#567): the labelled requirement is fixed at 6, so it is its share that shrinks, 50% at the default to 6% at 96 (share.ts:29-33). |
| cross-modal-retrieval | budget-split | pass |  |
| cross-validation | budget-split | pass | Borderline: the default, 200 held out against 800 trained on, is a dataset of 1,000, yet at the slider's 900 the bar shows 53% held out where 900 of 1,000 would be 90%, because the rest is held fixed (share.ts:29-33). The caption names no dataset size, so the figure misleads without the caption claiming anything it cannot show. |
| curriculum | budget-split | pass |  |
| custom-kernel | budget-split | pass |  |
| data-augmentation | budget-split | pass |  |
| data-filtering | budget-split | pass |  |
| data-parallelism | budget-split | pass |  |
| data-poisoning | budget-split | pass |  |
| data-provenance | budget-split | pass | Borderline: "this bar only moves one way" is true of a real corpus, not of the figure, whose slider drags both ways and whose bar follows it (BudgetSplit.tsx:110-119). What it asks the reader to watch, the unattributed count taking over, is drawn. |
| data-versioning | budget-split | pass |  |
| deceptive-alignment | budget-split | pass | Borderline: the slider is `untested_conditions`, the conditions never visited, rather than the space of possible triggers the caption names. The untested region dominating is drawn, 93% at the top. |
| decision-tree | budget-split | pass | rewritten (#567): no pure training set; the slider is the impurity removed, named by its cause, depth, beside what visibly moves; it runs 30% at the default 3 to 74%, just short of three quarters, at 20 against a fixed 7 (share.ts:29-33). |
| decoder-only-transformer | budget-split | pass |  |
| deduplication | budget-split | pass | rewritten (#567): the rest is now a fixed six for scale, not a single original; the repeats' share runs 50% at 6 to 94% at 96 (share.ts:29-33). |
| deep-ensemble | budget-split | pass |  |
| denoising-schedule | budget-split | pass | Borderline: "the total is yours to divide" describes one budget re-divided, but the template holds the late steps at 18 and grows the total as the high-noise steps rise (share.ts:29-33). In share terms, which is what is drawn, detail does lose the budget. |
| differential-privacy | budget-split | pass | rewritten (#567): the rest is now a fixed six for scale, not a budget held back that runs down; spending runs 50% at the default 6 to 94% at 96 (share.ts:29-33). |
| disaggregated-serving | budget-split | pass | Borderline: "both terms grow with prompt length", but on screen only the transfer does; the time the split saves is the fixed rest, 40 (share.ts:29-33), and there is no prompt-length control. The gain disappearing is drawn, 9% left at the top. |
| disparate-impact | budget-split | pass |  |
| document-understanding | budget-split | pass |  |
| double-descent | budget-split | pass |  |
| effective-context-length | budget-split | pass | Borderline: the slider is `unusable_context`, the advertised length less the 8 it still performs over, so its value is not the advertised length the caption names. The unusable share dominating is drawn, though it already holds 75% at the default. |
| elastic-training | budget-split | pass |  |
| elastic-weight-consolidation | budget-split | pass |  |
| elo-rating | budget-split | pass | rewritten (#567): the square-root law is gone; the unresolved share is 40 / (votes + 40), which falls fastest at the left, 83% at the default 8 to 9% at 400 (share.ts:29-33). |
| embodiment-gap | budget-split | pass |  |
| encoder-decoder | budget-split | pass |  |
| energy-cost-of-inference | budget-split | pass | rewritten (#567): the two lines are now the bar passing half, which it does once, at 100 against training's fixed 100; serving runs 17% at the default 20 to 88% at 700 (share.ts:29-33). |
| energy-cost-of-training | budget-split | pass | rewritten (#567): "take the bill" is now "most of"; overhead runs 25% at the default 20 to 87% at 400 against a fixed 60 (share.ts:29-33). |
| ensemble-methods | budget-split | pass |  |
| entity-linking | budget-split | pass | Borderline: there is no depth control, and "81% at four" is not a position on the slider: the default, 6, leaves 87% intact and the next step, 20, leaves 67% (share.ts:29-33). The drag the caption names, the broken count, is the slider, and end-to-end accuracy falling is drawn. |
| epistemic-uncertainty | budget-split | pass |  |
| evaluation-disaggregation | budget-split | pass |  |
| evidence-lower-bound | budget-split | pass |  |
| execution-feedback | budget-split | pass |  |
| expectation-maximization | budget-split | pass |  |
| experience-replay | budget-split | pass |  |
| experiment-tracking | budget-split | pass |  |
| exploration-exploitation | budget-split | pass | Borderline: the slider reads as the rate in percent, 10 at the default where the bar shows 10%, but the exploiting side is fixed at 90 (share.ts:29-33), so 50 draws 36% and the top, 100, draws 53%. The caption states no number, and the share it calls the rate does rise. |
| exposure-bias | budget-split | pass |  |
| failure-recovery | budget-split | pass |  |
| feature-pyramid | budget-split | pass | rewritten (#567): the slider is named as the coarse pixels it is, and the bar stops only where the slider ends, at 33 of 100, which reads 25% (share.ts:29-33). |
| feature-store | budget-split | pass |  |
| federated-learning | budget-split | pass |  |
| feed-forward-network | budget-split | pass | share_rest set to 1,024 (#607), so the bar is the parameter split again: d_ff against 1,024 (2·d_model) reads 33% at 512, 50% at 1,024, 67% at 2,048 and 80% at 4,096 (share.ts:29-33). The caption's half and two thirds are its 1,024 and 2,048; the engineer caption's 4/6 is the same 67%. |
| feedback-loop | budget-split | pass |  |
| few-shot-learning | budget-split | pass | rewritten (#567): the rest is now four queries, the share_rest the bar holds, not a single query; the support's share runs 50% at 4 to 97% at 128 (share.ts:29-33). |
| fill-in-the-middle | budget-split | pass | rewritten (#567): "take the corpus" is now three quarters, which the top of the slider reads: 300 against a fixed 100 is 75% (share.ts:29-33). The slider is `fim_documents`, named by its cause, the rate, beside what visibly moves. |
| fine-tuning | budget-split | pass |  |
| fisher-weighted-merging | budget-split | pass |  |
| flash-attention | budget-split | pass | rewritten (#567): the rest no longer contains the part, and the undrawn residency trade is gone; the saving runs 11% at 16 to 80% at 512 against a fixed 128 (share.ts:29-33). |
| flops | budget-split | pass |  |
| flow-matching | budget-split | pass | rewritten (#567): the rest is now a fixed six for scale, not the single evaluation a straight path needs; the share runs 50% at 6 to 94% at 96 (share.ts:29-33). |
| foundation-model | budget-split | pass |  |
| function-calling | budget-split | pass |  |
| generative-adversarial-network | budget-split | pass |  |
| gpu-memory-hierarchy | budget-split | pass |  |
| gradient-accumulation | budget-split | pass | rewritten (#567): the bar is now the passes, which the micro-batch count raises, so nothing is drawn backwards; it runs 20% at 1 to 89% at 32 against a fixed 4 (share.ts:29-33). |
| gradient-leakage | budget-split | pass | rewritten (#567): the rest is now a fixed four for scale, not the single example an attacker wants; the batch's share runs 50% at 4 to 97% at 128 (share.ts:29-33). |
| grammar-constrained-decoding | budget-split | pass | Borderline: the slider is `masked_tokens`, the count strictness produces, rather than the strictness the caption names. Almost everything being masked is drawn, 91% at the top. |
| graph-capture | budget-split | pass |  |
| graph-convolution | budget-split | pass |  |
| graph-expressivity | budget-split | pass | rewritten (#567): the blind spot is fixed at 24 pairs, so it is its share that shrinks, 67% at the default to 8% at 288 (share.ts:29-33). The slider is `separable_pairs`, named by its cause, expressivity, beside what visibly moves. |
| graph-neural-network | budget-split | pass |  |
| grokking | budget-split | pass |  |
| grounding | budget-split | pass |  |
| group-vs-individual-fairness | budget-split | pass |  |
| grouped-query-attention | budget-split | pass |  |
| hierarchical-rl | budget-split | pass | rewritten (#567): the rest is now a fixed eight for scale, not the launching decision; the option's share runs 50% at 8 to 94% at 128 (share.ts:29-33). |
| human-evaluation | budget-split | pass |  |
| human-in-the-loop | budget-split | pass |  |
| hybrid-search | budget-split | pass | rewritten (#567): the dense end is no longer promised; the bar runs 0% at 0 to 67% at 100 against the fixed 50 (share.ts:29-33). |
| image-generation-evaluation | budget-split | pass | rewritten (#567): no metric is asked to be watched; copies run 33% at the default 20 to 91% at 400 against a fixed 40 (share.ts:29-33). |
| implicit-feedback | budget-split | pass | rewritten (#567): the rest is now eight positives, the share_rest the bar holds, not a single one; the negatives' share runs 50% at 8 to 94% at 128 (share.ts:29-33). |
| implicit-regularization | budget-split | pass |  |
| in-context-learning | budget-split | pass |  |
| inductive-bias | budget-split | pass |  |
| inference-accelerator | budget-split | pass |  |
| inference-scaling-law | budget-split | pass |  |
| information-bottleneck | budget-split | pass |  |
| instance-segmentation | budget-split | pass | Borderline: the slider is `mask_heads`, the compute in them, rather than the object count the caption names. The per-object cost overtaking the per-image one is drawn, past 40. |
| instruction-tuning | budget-split | pass |  |
| instrumental-variable | budget-split | pass |  |
| interconnect-topology | budget-split | pass | rewritten (#567): "take the traffic" is now "most of"; the slow tier runs 25% at the default 20 to 83% at 300 against a fixed 60 (share.ts:29-33). The slider is `cross_node_bytes`, named by its cause, the parallelism's spread, beside what visibly moves. |
| intervention | budget-split | pass |  |
| invariant-risk-minimization | budget-split | pass |  |
| jailbreak | budget-split | pass | Borderline: the slider and the solid segment are labelled `attempts`, while the caption makes that segment the prompts that get through, so every added attempt is drawn as a success against a fixed 24 refusals (share.ts:29-33). The success share it asks the reader to watch does grow. |
| job-scheduling | budget-split | pass |  |
| k-means-clustering | budget-split | pass | Borderline: the slider is `variance_removed`, not k, so each step removes the same variance; the shrinking gain on screen is the share's own curve (share.ts:7-11) rather than each cluster buying less. The share does slow as claimed. |
| k-nearest-neighbors | budget-split | pass |  |
| kernel-fusion | budget-split | pass | rewritten (#567): no collapse into one pass; on-chip work runs 38% at the default 3 to 76% at 16 against a fixed 5 (share.ts:29-33). |
| kl-divergence | budget-split | pass |  |
| knowledge-conflict | budget-split | pass |  |
| knowledge-graph | budget-split | pass |  |
| knowledge-graph-embedding | budget-split | pass | rewritten (#567): the representable patterns are fixed at 4, so the reach falls as a share, 50% at the default to 6% at 60 (share.ts:29-33). |
| kv-cache | budget-split | pass |  |
| latent-diffusion | budget-split | pass | rewritten (#567): the saving is fixed at 56, so it is its share that shrinks, 87% at the default 8 to 47% at 64 (share.ts:29-33). As before, the 64-cell side the default implies still draws 47% removed at the slider's 64; the caption names no pixel size. |
| length-extrapolation | budget-split | pass | Borderline: the slider is `unseen_pairs`, not the inference length the caption names, and no position on it is marked as ten times the training length. Unseen distances taking the sequence is drawn, 92% at the top. |
| likelihood-vs-sample-quality | budget-split | pass |  |
| linear-regression | budget-split | pass |  |
| logical-constraint | budget-split | pass |  |
| logit | budget-split | pass |  |
| long-context-training | budget-split | pass |  |
| long-horizon-agent | budget-split | pass |  |
| long-short-term-memory | budget-split | pass |  |
| lora | budget-split | pass |  |
| loss-landscape | budget-split | pass |  |
| loss-spike | budget-split | pass | rewritten (#567): "eat the run" is now three quarters; the replay runs 7% at the default 300 to 75% at 12,000 against a fixed 4,000 (share.ts:29-33). |
| lost-in-the-middle | budget-split | pass | Borderline: the slider is `middle_positions`, the context length less the 20 positions at the ends, rather than the context length the caption names. The middle taking almost all of it is drawn, 95% at the top. |
| lottery-ticket-hypothesis | budget-split | pass | rewritten (#567): the rest is now a fixed 24 for scale, not the network containing the ticket; the ticket runs 20% at the default 6 to 91% at 256 (share.ts:29-33). |
| low-resource-language | budget-split | pass |  |
| machine-translation | budget-split | pass |  |
| machine-unlearning | budget-split | pass |  |
| manifold-hypothesis | budget-split | pass | rewritten (#567): the rest is now the ambient dimensions left empty, not the space containing the data; the default, 40 against 760, reads 5% (share.ts:29-33). |
| markov-decision-process | budget-split | pass |  |
| maximum-likelihood | budget-split | pass |  |
| mechanistic-interpretability | budget-split | pass |  |
| memorisation | budget-split | pass |  |
| memory-bandwidth-wall | budget-split | pass | rewritten (#567): "take the workload" is now "most of"; memory-bound kernels run 17% at the default 6 to 89% at 240 against a fixed 30 (share.ts:29-33). The slider is `memory_bound_kernels`, named by its cause, the hardware generation, beside what visibly moves. |
| memory-planning | budget-split | pass |  |
| merge-interference | budget-split | pass | Borderline: "the useful signal grows only linearly", but on screen it is the fixed rest, 30, and does not grow at all (share.ts:29-33); there is no model-count control for the square either. The contested set taking over is drawn. |
| merge-vs-ensemble | budget-split | pass | rewritten (#567): it is the merge's cost, share_rest 1, that is said to stay, not its bar; the ensemble runs 50% at the default 1 to 93% at 13 (share.ts:29-33). |
| message-passing | budget-split | pass | rewritten (#567): "swallow the graph" is now outgrowing the fixed 36, which reach passes at 36; it runs 25% at the default 12 to 91% at 384 (share.ts:29-33). |
| meta-learning | budget-split | pass | rewritten (#567): the rest is now a fixed six for scale, not a single meta-step; adaptation's share runs 50% at 6 to 94% at 96 (share.ts:29-33). |
| minimum-description-length | budget-split | pass | rewritten (#567): the saving is fixed at 24 bits and is no longer said to be consumed; the model's bits pass it at 24 and reach 89% at 192 (share.ts:29-33). |
| mixed-precision-training | budget-split | pass |  |
| mixture-of-depths | budget-split | pass | rewritten (#567): the processed tokens are fixed at 40, so it is their share that falls, 50% at the default to 9% at 400 (share.ts:29-33). |
| modality-fusion | budget-split | pass |  |
| modality-imbalance | budget-split | pass |  |
| mode-collapse | budget-split | pass | rewritten (#567): coverage no longer disappears; the covered modes are fixed at 18 and hold 9% at 192 (share.ts:29-33). |
| mode-connectivity | budget-split | pass | rewritten (#567): the wall no longer disappears; the straight-line barrier is fixed at 6, and the removed part runs 50% at the default to 94% at 96 (share.ts:29-33). |
| model-based-rl | budget-split | pass |  |
| model-card | budget-split | pass |  |
| model-cascade | budget-split | pass | rewritten (#567): the saving is no longer named; the cheaply settled requests are fixed at 40 and their share falls from 83% at the default to 9% at 400 (share.ts:29-33). The cost crossing is context: no cost is drawn, and the bar's halfway point, at 40, is not it. |
| model-merging | budget-split | pass |  |
| model-predictive-control | budget-split | pass |  |
| model-soup | budget-split | pass |  |
| model-versioning | budget-split | pass |  |
| model-written-evaluation | budget-split | pass |  |
| monte-carlo-tree-search | budget-split | pass |  |
| multi-agent-systems | budget-split | pass |  |
| multi-hop-question-answering | budget-split | pass |  |
| multi-query-attention | budget-split | pass | Borderline: the slider is `heads_shared_away`, the head count less one, so a reader taking its value for the head count is off by one. The saving collapsing as it is dragged down is drawn. |
| multilingual-model | budget-split | pass | rewritten (#567): the one language's share is now said to flatten, which 6 / (languages + 6) does: 50% at the default 6, 33% at 12, 6% from 88 to 96 (share.ts:29-33). |
| mutual-information | budget-split | pass |  |
| n-gram-model | budget-split | pass |  |
| neural-audio-codec | budget-split | pass |  |
| neuro-symbolic | budget-split | pass |  |
| noise-contrastive-estimation | budget-split | pass | Borderline: the caption never says what the rest is; read as the one positive that "per positive" counts against, 16 negatives would draw 94%, not the 50% that `share_rest` 16 gives at the default (share.ts:29-33). The contrast dominating as negatives rise is drawn. |
| normalizing-flow | budget-split | pass | rewritten (#567): the cost is fixed at 8 and is no longer said to be recovered; the stack passes it at 8 and reaches 94% at 128 (share.ts:29-33). |
| number-format | budget-split | pass |  |
| numerical-stability | budget-split | pass | rewritten (#567): the rest is now the 24 digits that survive, not the format containing the lost ones, and the slider is named as the cancelled digits; they run 25% at the default 8 to 83% at 120 (share.ts:29-33). |
| object-detection | budget-split | pass | Borderline: the slider is `background_anchors`, not the resolution the caption names, and its left end, 0, draws no background at all, where the caption says it was already almost all background. From the first step, 200, it is 91% and barely moves after, as claimed, rounding to 100% at the top, where the matching handful leaves the bar. |
| offline-online-gap | budget-split | pass |  |
| offline-rl | budget-split | pass |  |
| offload | budget-split | pass |  |
| open-weights | budget-split | pass | rewritten (#567): control no longer disappears; it is fixed at 40 and holds 9% at 400 (share.ts:29-33). |
| operator-fusion-pass | budget-split | pass |  |
| optimizer-state | budget-split | pass |  |
| paged-attention | budget-split | pass | Borderline: the trade's other side, bookkeeping, has no mark. The side that does, the slack, falls as the block grows, from 80% at block 4 to 20% at 64 (share.ts:29-33), so on screen the drag shrinks fragmentation and gives nothing for it. |
| parametric-vs-retrieved-knowledge | budget-split | pass |  |
| parsing | budget-split | pass | Borderline: the slider is `ambiguous_spans`, the count, rather than the sentence length the caption names. Ambiguity dominating is drawn, 88% at the top. |
| pass-at-k | budget-split | pass | Borderline: the default, k = 10 against 90 unsolved, reads as 10 problems of 100, and the slider runs to 100, where the bar shows 53% solved, because the unsolved are held fixed and k itself is drawn as the solved count (share.ts:29-33). The metric climbing is drawn. |
| patch-embedding | budget-split | pass | rewritten (#567): no crowding out; the image runs 10% at the default 196, reads 60% at 2,744, 61% at 2,842 and 63% at 3,136 against a fixed 1,852 (share.ts:29-33). |
| permutation-symmetry | budget-split | pass | Borderline: at the top of the slider, 200, the distinct solutions still hold 11% of the bar (share.ts:29-33), short of being swamped, though the caption itself says a share can only show this as saturation. |
| pipeline-parallelism | budget-split | pass |  |
| policy-gradient | budget-split | pass | Borderline: the slider is `variance_reduced`, the variance removed, rather than the baseline quality the caption names. How much of the noise the baseline removes is drawn. |
| position-interpolation | budget-split | pass | Borderline: the slider is `stretched_frequencies`, the bands stretched, rather than the compression the caption names. Long range bought with local resolution is drawn as the stretched share rising. |
| post-training-quantization | budget-split | pass |  |
| prefill-and-decode | budget-split | pass |  |
| prefix-caching | budget-split | pass |  |
| principal-component-analysis | budget-split | pass | rewritten (#567): no claim that a few carry most; the captured share runs 10% at the default 10 to 69% at 200 against a fixed 90 (share.ts:29-33). |
| process-supervision | budget-split | pass | rewritten (#567): the rest is now twenty outcome bits from twenty chains, the share_rest the bar holds, and the slider is named as the step labels it is; their share runs 13% at the default 3 to 94% at 300 (share.ts:29-33). |
| production-monitoring | budget-split | pass | Borderline: the slider is `unlabelled_predictions`, the count, rather than the label latency the caption names. The unlabelled share taking everything is drawn, 91% at the top. |
| program-repair | budget-split | pass | Borderline: the slider is `overfitted_patches`, the count, rather than the suite's weakness the caption names. The wrong patches taking over is drawn, 90% at the top. |
| prompt-engineering | budget-split | pass | rewritten (#567): the investment no longer evaporates; the surviving part is fixed at 30, and the lost part runs 17% at the default 6 to 91% at 300 (share.ts:29-33). |
| prompt-injection | budget-split | pass | Borderline: the trusted part is already the minority where the slider opens, 25% at 3,000 untrusted tokens; it is the majority only below 1,000, to the left of the default. Dragging up from the default shrinks it further, to 5%. |
| prompt-tuning | budget-split | pass |  |
| promptable-segmentation | budget-split | pass | rewritten (#567): the encoder's share no longer falls away; it is half between 180 and 210 clicks and still 18% at 900 against a fixed 200 (share.ts:29-33). |
| proprioception | budget-split | pass |  |
| prosody-control | budget-split | pass |  |
| proxy-variable | budget-split | pass | rewritten (#567): "take the model" is now "carry most of"; the proxy runs 17% at the default 8 to 87% at 260 against a fixed 40 (share.ts:29-33). The slider is `proxy_signal`, named by its cause, the proxy's correlation, beside what visibly moves. |
| pruning | budget-split | pass |  |
| q-learning | budget-split | pass | Borderline: consecutive samples already hold only 25% where the slider opens, 24 replayed updates against 8; they dominate only below 8, to the left of the default. Dragging up from the default shrinks them further, to 6%. |
| qlora | budget-split | pass |  |
| quantized-kv-cache | budget-split | pass |  |
| rate-distortion | budget-split | pass | rewritten (#567): the distortion is fixed at 18 bits, so it is its share that shrinks, 75% at the default 6 to 11% at 144 (share.ts:29-33). |
| react | budget-split | pass |  |
| reasoning-rl | budget-split | pass | Borderline: the slider is `unverifiable_problems`, the count, rather than the domain's width the caption names. The checkable set becoming the small part is drawn, 7% at the top. |
| reasoning-trace | budget-split | pass |  |
| recurrent-neural-network | budget-split | pass |  |
| red-teaming | budget-split | pass | rewritten (#567): the blind spot is now said never to close, which the fixed 18 cannot; the probed share runs 25% at the default 6 to 91% at 192 (share.ts:29-33). |
| regression-suite | budget-split | pass |  |
| repository-context | budget-split | pass | Borderline: the slider is `excluded_tokens`, the repository less the 32 that fit, rather than the repository size the caption names. Almost all of it falling outside is drawn, 96% at the top. |
| representation-bias | budget-split | pass |  |
| reranking | budget-split | pass |  |
| retrieval-augmented-generation | budget-split | pass |  |
| reward-hacking | budget-split | pass | Borderline: the slider is `proxy_gain`, the reward gained, rather than the optimisation pressure the caption names. The proxy coming apart from the fixed true quality is drawn. |
| reward-model | budget-split | pass |  |
| reward-shaping | budget-split | pass |  |
| rollback | budget-split | pass | rewritten (#567): the linear claim is gone; the bar reads 50% at 60 minutes and 80% at 240 against the fixed 60 (share.ts:29-33). |
| saddle-point | budget-split | pass |  |
| safety-benchmark-validity | budget-split | pass |  |
| safety-envelope | budget-split | pass | Borderline: the slider is `vetoed_commands`, the count, rather than the envelope's tightness the caption names. The policy losing authority as vetoes rise is drawn. |
| sandboxing | budget-split | pass |  |
| scalable-oversight | budget-split | pass | Borderline: at the top of the slider, 500, the outputs a supervisor can check still hold 11% of the bar (share.ts:29-33), short of training on nothing anyone confirmed. The unverifiable share taking over is drawn. |
| schema-conformance | budget-split | pass | Borderline: every output on the bar is conformant, so conformity is the whole bar and cannot be seen rising; what moves is the wrong share, 17% to 88%, against correctness fixed at 30 (share.ts:29-33). The slider is the wrong outputs, not the schema's tightness the caption names. |
| script-and-orthography | budget-split | pass | rewritten (#567): the rest is now twelve canonical strings, the share_rest the bar holds, not the one a normaliser keeps; the variants' share runs 25% at the default 4 to 94% at 192 (share.ts:29-33). |
| search-over-thoughts | budget-split | pass | rewritten (#567): no exponential; the slider is named as the calls, with branching and depth as their cause; the tree runs 38% at the default 24 to 95% at 700 (share.ts:29-33). |
| secure-aggregation | budget-split | pass |  |
| selective-state-space | budget-split | pass | rewritten (#567): "everything" is now "nearly everything"; the tokens let pass are fixed at 12 and hold 6% at 192 (share.ts:29-33). |
| self-consistency | budget-split | pass | rewritten (#567): the rest is now a fixed twenty for scale, not a single greedy sample; voting's share runs 17% at the default 4 to 91% at 200 (share.ts:29-33). |
| self-play | budget-split | pass | rewritten (#567): the rest is now a fixed twenty for scale, not the current best alone; the pool's share runs 17% at the default 4 to 94% at 300 (share.ts:29-33). |
| self-reflection | budget-split | pass | rewritten (#567): "crowd out the work" is now "most of"; reflections run 25% at the default 300 to 87% at 6,000 against a fixed 900 (share.ts:29-33). |
| self-supervised-learning | budget-split | pass |  |
| semantic-segmentation | budget-split | pass | Borderline: the square of the stride is the law the caption gives for the pixel count, and there is no stride control; the slider adds pixels in equal steps of 32 and the share it draws flattens (share.ts:7-11). What it asks the reader to watch, guessing taking the image, is drawn, 94% at the top. |
| sequence-labelling | budget-split | pass | rewritten (#567): no token rate is set beside it; the slider is named as the broken count, with the token error rate as its cause; it runs 13% at the default 6 to 86% at 240 (share.ts:29-33). |
| sequence-parallelism | budget-split | pass |  |
| sequence-to-sequence | budget-split | pass |  |
| shadow-deployment | budget-split | pass | Borderline: mirrored requests duplicate the live traffic, so mirroring all of it, 100, is the most there is, and the bar draws that as 50%; the slider runs on to 400, four times the traffic being copied (share.ts:29-33). The second bill growing is drawn. |
| shape-specialization | budget-split | pass | Borderline: the slider is `padding_waste`, the waste itself, rather than the bucket coarseness the caption names. The waste growing is drawn. |
| sparsity-hardware | budget-split | pass | rewritten (#567): the slider is named as the skipped weights it is, and half is said to be where it ends, which it is: 100 against 100 reads 50% (share.ts:29-33). |
| speaker-embedding | budget-split | pass |  |
| specification-gaming | budget-split | pass | Borderline: the slider is `optimised_beyond_agreement`, the disagreement itself, rather than the optimisation pressure the caption names. The disagreement taking everything is drawn, 91% at the top. |
| speculative-decoding | budget-split | pass | Borderline: the acceptance rate is not drawn, and nothing on screen turns where it "stops keeping up": the verify share falls from 80% to 33% the whole way (share.ts:29-33). Verification amortising is drawn. |
| speech-representation-learning | budget-split | pass | rewritten (#567): "little context left" is now near two thirds masked, which the top of the slider reads: 100 against a fixed 52 is 66% (share.ts:29-33). |
| speech-tokenization | budget-split | pass | Borderline: the slider is `acoustic_tokens`, rather than the acoustic levels the caption names, which set the tokens per frame. The acoustic tokens swamping the sequence is drawn, 97% at the top. |
| stability-plasticity | budget-split | pass |  |
| state-space-model | budget-split | pass |  |
| statistical-significance | budget-split | pass |  |
| straggler | budget-split | pass | Borderline: the mean step time the caption says barely moves is not drawn; the only mark, the waiting share, moves from 7% to 79% (share.ts:29-33). What it asks the reader to watch, waiting taking the step, is drawn. |
| straight-through-estimator | budget-split | pass |  |
| streaming-synthesis | budget-split | pass | rewritten (#567): the rest is now a fixed four for scale, not the one unit before audio starts; the chunk's share runs 50% at 4 to 97% at 128 (share.ts:29-33). |
| structured-output | budget-split | pass | Borderline: the slider is `malformed_sequences`, the count, rather than the output length the caption names. The malformed set swallowing the space is drawn, 90% at the top. |
| structured-sparsity | budget-split | pass | Borderline: the slider is `realised_speedup`, the compression that turns into latency, rather than the structure the caption names. The saving becoming real is drawn. |
| superposition | budget-split | pass |  |
| support-vector-machine | budget-split | pass | Borderline: the default, 12 support vectors against 288, is a training set of 300, yet at the slider's 300, every point a support vector, the bar shows 51%, because the rest is held fixed (share.ts:29-33). The caption names no training-set size, so the figure misleads without the caption claiming anything it cannot show. |
| sycophancy | budget-split | pass |  |
| synthesis-evaluation | budget-split | pass |  |
| synthetic-data | budget-split | pass |  |
| system-prompt | budget-split | pass |  |
| tail-latency | budget-split | pass | Borderline: the slider and the solid segment are labelled `fanout_calls`, while the caption makes that segment the spoiled pages, and the per-call percentile it says never moved is not drawn. The one point it gives holds: ten calls draw 9%, about one page in ten (share.ts:29-33). |
| task-arithmetic | budget-split | pass | Borderline: the slider is `conflicting_coordinates`, the count, rather than the number of task vectors the caption names. Conflict taking the sum is drawn, 91% at the top. |
| task-decomposition | budget-split | pass |  |
| task-interference | budget-split | pass |  |
| teacher-forcing | budget-split | pass |  |
| teleoperation-data | budget-split | pass |  |
| temporal-difference-learning | budget-split | pass |  |
| tensor-core | budget-split | pass | Borderline: the slider is `matmul_flops`, the work itself, rather than the layer width the caption names. Matmul dominating with a remainder that never reaches zero is drawn, 7% left at the top. |
| tensor-parallelism | budget-split | pass |  |
| test-generation | budget-split | pass | Borderline: the slider is `generated_tests`, while the solid segment it sets is the behaviours exercised, so each test is drawn as one more behaviour reached. Coverage saturating below the specification is drawn, 90% at the top. |
| test-time-compute | budget-split | pass |  |
| throughput | budget-split | pass |  |
| tiling | budget-split | pass | rewritten (#567): the rest is now a fixed six for scale, not the load itself, and the cliff is gone; the slider is named as the reuse it is, with tile size as its cause; the share runs 50% at 6 to 94% at 96 (share.ts:29-33). |
| token-embedding | budget-split | pass |  |
| tokenizer-fairness | budget-split | pass | Borderline: the slider is `extra_tokens`, the surcharge itself, rather than the fertility the caption names. The surcharge exceeding the message is drawn, past 6. |
| tool-schema | budget-split | pass |  |
| tool-selection | budget-split | pass |  |
| training-corpus-contamination | budget-split | pass |  |
| training-data-extraction | budget-split | pass |  |
| training-data-licensing | budget-split | pass |  |
| training-observability | budget-split | pass |  |
| training-serving-skew | budget-split | pass |  |
| transfer-learning | budget-split | pass | rewritten (#567): the retrained layers are fixed at 12, so it is their share that falls, 75% at the default 4 to 5% at 240 (share.ts:29-33). |
| transformer-block | budget-split | pass | share_rest set to 1,024 (#607), so the bar is the parameter split again: d_ff against 1,024 (2·d_model) reads 33% at 512, 50% at 1,024, 67% at 2,048 and 80% at 4,096 (share.ts:29-33). The caption's half and two thirds are its 1,024 and 2,048, which the math body's two thirds at 4·d_model now agrees with. |
| trend-decomposition | budget-split | pass | rewritten (#567): the residual is fixed at 6, so it is its share that shrinks, 50% at the default to 3% at 192 (share.ts:29-33). |
| two-tower-retrieval | budget-split | pass | rewritten (#567): request-time work no longer vanishes; it is fixed at 4 and holds 2% at 160 (share.ts:29-33). |
| vanishing-gradient | budget-split | pass | rewritten (#567): the trainable layers are fixed at 20, so it is their share that shrinks, 83% at the default 4 to 6% at 300; no position in the stack is drawn (share.ts:29-33). The exponential is the gradient's and is not drawn; the share falls as 20 / (attenuated + 20). |
| variational-autoencoder | budget-split | pass | rewritten (#567): the slider is named as the KL term it is, and no KL weight is named; raising it is no longer said to pull the latent toward the prior; the KL share runs 17% at the default 8 to 83% at 200 (share.ts:7-11, 29-33). |
| video-generation | budget-split | pass |  |
| video-understanding | budget-split | pass | rewritten (#567): "take the budget" is now "most of"; motion runs 11% at the default 5 to 85% at 220 against a fixed 40 (share.ts:29-33). The slider is `fast_pathway`, named by its cause, the temporal sampling, beside what visibly moves. |
| vision-language-action | budget-split | pass | rewritten (#567): the robot data is fixed at 6, so it is its share that shrinks, 20% at the default 24 to 2% at 256 (share.ts:29-33). |
| vision-language-model | budget-split | pass |  |
| vocoder | budget-split | pass | rewritten (#567): the sequential samples are fixed at 6 and no longer vanish; their share falls from 50% at the default to 6% at 96 (share.ts:29-33). |
| voice-conversion | budget-split | pass |  |
| weak-to-strong-generalization | budget-split | pass |  |
| weight-averaging | budget-split | pass | rewritten (#567): the rest is now a fixed twenty for scale, not a single final checkpoint; the window's share runs 23% at the default 6 to 92% at 240 (share.ts:29-33). |
| word-embedding | budget-split | pass |  |
| word-error-rate | budget-split | pass |  |
| world-model | budget-split | pass |  |
| zero-redundancy-optimizer | budget-split | pass | rewritten (#567): the replicated part is fixed at 8, so its share shrinks to 11% at 64 workers, not toward nothing (share.ts:29-33). |
