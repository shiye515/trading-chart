# Measurement tools

[Open the measurement tools live demo](https://shiye515.github.io/trading-chart/feature.html?feature=measurement-tools).

## Measure

Select **Measure** in the left toolbar and drag between two points in the price
plot. The pinned range stays attached to its UTC time and raw-price anchors as
the chart pans, zooms or resizes. Its label shows the signed price move,
percentage change, bars crossed and elapsed time; feeds with `minMove` and
`priceScale` metadata also show tick distance. A new drag replaces the current
measurement. Press Escape or choose another tool to clear it. Measurements are
temporary and are not included in drawings, undo history or saved layouts.

## Price range

Select **Prediction and measurement tools** > **Price range**, then drag between
two points in the price plot. The persistent range displays the signed price
change, percentage change, bars crossed and elapsed time. It remains anchored to
its UTC time and raw-price coordinates, can be moved or edited with Cursor, and
is included in Undo/Redo and saved chart layouts. A click or drag narrower than
8 CSS pixels in either direction does not create a range.

## Date and Price Range

Select **Prediction and measurement tools** > **Date and Price Range**, then
drag opposite corners over the price plot. The persistent box reports UTC date
bounds, lower and upper prices, bars crossed and the absolute price span. Use
Cursor to move the box or edit a corner; it participates in Undo/Redo and saved
chart layouts. This displays interval bounds, while Price range reports a signed
price move and Measure remains a temporary overlay.

## Anchored VWAP

Select **Prediction and measurement tools** > **Anchored VWAP**, then click a
bar in the price plot. The drawing snaps to the nearest bar and plots cumulative
HLC3 weighted by volume from that bar through the latest loaded bar. Its label
shows the latest value. Drag the curve to move its anchor to another bar; the
drawing participates in Undo/Redo and saved chart layouts.

## Fixed Range Volume Profile

Select **Prediction and measurement tools** > **Fixed Range Volume Profile**,
then click two different bars in the price plot to choose the inclusive time
range. The persistent drawing shows an OHLCV-estimated volume-at-price profile,
its point of control and a 70% value area. It follows the raw primary bars and
current price scale, and participates in endpoint editing, Undo/Redo and saved
chart layouts. The profile estimates volume uniformly across the price rows
intersected by each bar; it does not reconstruct trade-level volume.

## Long and Short Position

Select **Prediction and measurement tools** > **Long position** or **Short
position**, then drag from the entry price toward the stop level. Long positions
require the stop below entry; short positions require it above entry. The tool
draws separate risk and reward zones and derives a target at a fixed 2:1
risk/reward ratio. Its label reports the risk and target distances and percentages;
it does not estimate account-sized P&L. Drag the entry/stop handles or the body to
adjust the plan. Positions are drawings and are included in Undo/Redo and saved
chart layouts.

## Keyboard shortcuts

| Input    | Context                            | Action                                                          |
| -------- | ---------------------------------- | --------------------------------------------------------------- |
| `Escape` | Measure tool active                | Clear the measurement and return to Cursor                      |
| `Escape` | Any other tool or a preview active | Cancel the preview (see [drawing-tools.md](./drawing-tools.md)) |

Choosing another toolbar tool also clears the temporary measurement. The
temporary Measure overlay is not undoable and is never written to saved layouts.

## Public API surface

The published package exports **no** measurement-specific props, callbacks or
types. The temporary Measure overlay, the persistent `priceRange` /
`datePriceRange` / `anchoredVwap` / `fixedRangeVolumeProfile` drawings and the
`longPosition` / `shortPosition` drawings are all created and edited through the
`<TradingChart />` toolbar UI. Persisting the persistent drawings works through
the public `layoutStorage` prop (see [drawing-tools.md](./drawing-tools.md)):
their serialized objects are part of the opaque `ChartLayoutRecord.content`
string, which storage adapters must preserve verbatim.

There is no imperative ref API for the Measure tool: selecting it, dragging the
range and clearing it happen only through the chart's own UI.

## Internal calculation helpers

The functions below are internal to the repository (they live under
`src/components/TradingChart/` and are **not** re-exported from the package
root). They are documented here with their exact source signatures for
contributors and tests that import them from `src/`.

### Measure overlay — `src/components/TradingChart/measurement.ts`

```ts
import type { Bar } from './model.js'
import type { DrawingAnchor } from './drawings/types.js'

export interface MeasurementMetrics {
  priceChange: number
  percentChange: number | null
  barCount: number
  elapsedMs: number
  tickCount: number | null
}

export interface MeasurementState {
  start: DrawingAnchor
  end: DrawingAnchor
  dragging: boolean
  tickSize: number | null
}

/** Calculate the signed movement between two raw-price/time anchors. */
export function measureRange(
  bars: readonly Bar[],
  start: DrawingAnchor,
  end: DrawingAnchor,
  tickSize?: number | null,
): MeasurementMetrics

export function formatElapsedTime(elapsedMs: number): string

/** Compact label shared by the ruler overlay and its tests. */
export function formatMeasurementLabel(metrics: MeasurementMetrics): string
```

Behavior details from the source:

- `percentChange` is `null` when `start.price <= 0`; otherwise it is
  `(priceChange / start.price) * 100`.
- `barCount` is the absolute difference between the indexes of the bars nearest
  to `start.time` and `end.time` (binary search over `bars`, `0` when either
  side has no bars or the time is non-finite).
- `elapsedMs` is `Math.abs(end.time - start.time)`.
- `tickCount` is `null` unless `tickSize` is a finite number greater than `0`;
  then it is `Math.round(priceChange / tickSize)`.
- `formatElapsedTime` renders `"<days>d <hours>h <minutes>m"`, dropping leading
  zero units (`"5m"`, `"2h 30m"`, `"1d 0h 5m"`).
- `formatMeasurementLabel` joins `"<movement>[ · <±N ticks>]"`, the bar count
  and the elapsed time with `" · "`; the tick segment appears only when
  `tickCount` is not `null`.

### Demo: computing the Measure label (internal API)

```tsx
// Internal modules — import inside this repository, not from the package root.
import {
  formatMeasurementLabel,
  measureRange,
} from './src/components/TradingChart/measurement.js'
import type { Bar } from './src/components/TradingChart/model.js'

const bars: readonly Bar[] = [
  {
    time: 1_700_000_000_000,
    open: 100,
    high: 101,
    low: 99,
    close: 100,
    volume: 10,
  },
  {
    time: 1_700_000_060_000,
    open: 100,
    high: 102,
    low: 100,
    close: 101,
    volume: 12,
  },
  {
    time: 1_700_000_120_000,
    open: 101,
    high: 103,
    low: 101,
    close: 102,
    volume: 14,
  },
]

const metrics = measureRange(
  bars,
  { time: bars[0]!.time, price: 100 },
  { time: bars[2]!.time, price: 102 },
  0.25,
)

formatMeasurementLabel(metrics) // "+2 · +8 ticks · 2 bars · 2m"
```

### Date and Price Range — `src/components/TradingChart/drawings/datePriceRange.ts`

```ts
export interface DatePriceRangeMetrics {
  startTime: number
  endTime: number
  lowerPrice: number
  upperPrice: number
  priceSpan: number
  barsCrossed: number
}

export function calculateDatePriceRange(
  bars: readonly Bar[],
  first: DrawingAnchor,
  second: DrawingAnchor,
): DatePriceRangeMetrics

export function formatDatePriceRangeLabel(
  metrics: DatePriceRangeMetrics,
  pricePrecision?: number,
): string
```

`calculateDatePriceRange` sorts both anchors: `startTime`/`endTime` and
`lowerPrice`/`upperPrice` are the min/max of the two anchors, `priceSpan` is
`upperPrice - lowerPrice`, and `barsCrossed` counts between the bars nearest to
the sorted times. `formatDatePriceRangeLabel` emits
`"<start UTC> – <end UTC> · <n> bars · <lower>–<upper> · Δ <span>"` using
`pricePrecision` when supplied.

### Demo: Date and Price Range metrics (internal API)

```tsx
// Internal module — import inside this repository, not from the package root.
import {
  calculateDatePriceRange,
  formatDatePriceRangeLabel,
} from './src/components/TradingChart/drawings/datePriceRange.js'

const metrics = calculateDatePriceRange(
  [],
  { time: 1_700_000_120_000, price: 101 },
  { time: 1_700_000_000_000, price: 99 },
)

metrics.startTime // 1_700_000_000_000 (sorted)
metrics.priceSpan // 2
formatDatePriceRangeLabel(metrics, 2)
// "2023-11-14 22:13 UTC – 2023-11-14 22:15 UTC · 0 bars · 99.00–101.00 · Δ 2.00"
```

### Anchored VWAP — `src/components/TradingChart/drawings/anchoredVwap.ts`

```ts
export interface AnchoredVwapPoint {
  time: number
  value: number
}

export interface SnappedVwapAnchor {
  index: number
  anchor: DrawingAnchor
}

/** Snap a UTC time to the nearest loaded bar; `null` when there are no bars. */
export function snapAnchoredVwapAnchor(
  bars: readonly Bar[],
  time: number,
): SnappedVwapAnchor | null

/**
 * Cumulative HLC3 weighted by volume from the bar nearest to `anchorTime`
 * through the latest loaded bar. Bars with non-finite OHLC or non-positive
 * volume are skipped; returns an empty array when nothing accumulates.
 */
export function calculateAnchoredVwap(
  bars: readonly Bar[],
  anchorTime: number,
): AnchoredVwapPoint[]
```

`snapAnchoredVwapAnchor` anchors at `{ time: bar.time, price: bar.close }` of
the nearest bar, which is why clicking anywhere near a bar moves the anchor to
that bar's close.

### Demo: Anchored VWAP curve (internal API)

```tsx
// Internal module — import inside this repository, not from the package root.
import { calculateAnchoredVwap } from './src/components/TradingChart/drawings/anchoredVwap.js'
import type { Bar } from './src/components/TradingChart/model.js'

const bars: readonly Bar[] = [
  { time: 1, open: 10, high: 12, low: 9, close: 11, volume: 100 },
  { time: 2, open: 11, high: 13, low: 10, close: 12, volume: 300 },
]

calculateAnchoredVwap(bars, 1.9)
// [
//   { time: 1, value: 32 / 3 ≈ 10.6667 },
//   { time: 2, value: (32/3·100 + 35/3·300) / 400 ≈ 11.4167 },
// ]
```

### Fixed Range Volume Profile — `src/components/TradingChart/volumeProfile.ts`

```ts
export interface VolumeProfileRow {
  index: number
  low: number
  high: number
  totalVolume: number
  upVolume: number
  downVolume: number
}

export interface VisibleVolumeProfile {
  rows: readonly VolumeProfileRow[]
  totalVolume: number
  pocIndex: number
  valueAreaLowIndex: number
  valueAreaHighIndex: number
  valueAreaVolume: number
}

/** Bars whose time falls inclusively inside the two anchor times. */
export function barsInFixedVolumeProfileRange(
  bars: readonly Bar[],
  firstTime: number,
  secondTime: number,
): readonly Bar[]

/**
 * Build a fixed number of price rows over the given bars and grow the value
 * area from the point of control. Returns `null` for a non-integer or
 * non-positive `rowCount`, a `valueAreaPercent` outside `(0, 100]`, or when
 * `bars` contains no valid bar.
 */
export function calculateVisibleVolumeProfile(
  bars: readonly Bar[],
  rowCount: number,
  valueAreaPercent: number,
): VisibleVolumeProfile | null
```

The Fixed Range Volume Profile drawing calls these with the two clicked bar
times and a 70% value area, then renders `rows` against the current price scale.

### Demo: volume profile rows (internal API)

```tsx
// Internal module — import inside this repository, not from the package root.
import { calculateVisibleVolumeProfile } from './src/components/TradingChart/volumeProfile.js'
import type { Bar } from './src/components/TradingChart/model.js'

const bars: readonly Bar[] = [
  { time: 1, open: 10, high: 12, low: 9, close: 11, volume: 100 },
  { time: 2, open: 11, high: 13, low: 10, close: 12, volume: 300 },
]

const profile = calculateVisibleVolumeProfile(bars, 10, 70)
profile?.pocIndex // index of the highest-volume row
profile?.valueAreaVolume // volume inside the 70% value area
```

### Long and Short Position — `src/components/TradingChart/drawings/positionMetrics.ts`

```ts
export type PositionDirection = 'long' | 'short'

export interface PositionMetrics {
  direction: PositionDirection
  entryPrice: number
  stopPrice: number
  targetPrice: number
  riskDistance: number
  rewardDistance: number
  riskPercent: number | null
  rewardPercent: number | null
  riskRewardRatio: 2
}

/** Derives the fixed 2R target and validates stop direction for a position. */
export function calculatePositionMetrics(
  direction: PositionDirection,
  entryPrice: number,
  stopPrice: number,
  scaleMode: 'regular' | 'percent' | 'indexed100' | 'log' = 'regular',
): PositionMetrics | null

/** Formats risk/reward values without implying account-level P&L. */
export function formatPositionLabel(
  metrics: PositionMetrics,
  pricePrecision?: number,
): string
```

Behavior details from the source:

- Returns `null` for non-finite prices, an invalid stop direction (long requires
  `stopPrice < entryPrice`; short requires `stopPrice > entryPrice`), a zero
  risk distance, a non-finite target, or — in `log` mode — non-positive entry,
  stop or target prices.
- `rewardDistance` is `riskDistance * 2`; `targetPrice` extends in the trade
  direction; the percentages are `null` when `entryPrice <= 0`.
- `riskRewardRatio` is the literal `2`, matching the drawn 2:1 target.
- `formatPositionLabel` emits
  `"Risk <r>[%] · Reward <r>[%] · R:R 2:1"`; percent segments are omitted when
  the corresponding percentage is `null`.

### Demo: position metrics (internal API)

```tsx
// Internal module — import inside this repository, not from the package root.
import {
  calculatePositionMetrics,
  formatPositionLabel,
} from './src/components/TradingChart/drawings/positionMetrics.js'

const metrics = calculatePositionMetrics('long', 100, 95)
metrics?.targetPrice // 110
metrics?.riskRewardRatio // 2
formatPositionLabel(metrics!, 2) // "Risk 5.00 (5.00%) · Reward 10.00 (10.00%) · R:R 2:1"

calculatePositionMetrics('long', 100, 105) // null — stop above entry
```
