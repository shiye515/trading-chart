# Indicators

[Open the indicators live demo](https://shiye515.github.io/trading-chart/feature.html?feature=indicators).

The Indicators toolbar opens the built-in studies and any custom definitions
registered for the chart. Studies can be added more than once, edited or
removed from their legend row. Moving Average (SMA), Exponential Moving
Average (EMA), Hull Moving Average (HMA), Kaufman's Adaptive Moving Average (KAMA), Volume Weighted Moving Average (VWMA), VWAP, Pivot Points Standard, Bollinger Bands, Parabolic SAR, Keltner Channels, Donchian Channels, Ichimoku Cloud, Volume Profile, Visible Range and Supertrend overlay the price plot. RSI, True Strength Index (TSI), Chande Momentum Oscillator (CMO), Choppiness Index (CHOP), Bollinger %B, Bollinger Bandwidth, MACD, Percentage Price Oscillator (PPO), TRIX, Awesome Oscillator, Volume,
Stochastic Oscillator, Aroon Indicator, Average True Range, Ultimate Oscillator, Average Directional Index, Vortex Indicator, Commodity Channel Index, Rate of
Change, Stochastic RSI, Money Flow Index, On-Balance Volume, Williams %R,
Chaikin Oscillator, Chaikin Volatility, Chaikin Money Flow, Price Volume Trend, Elder's Force Index and Accumulation/Distribution Line each use a synchronized pane
with their own value axis. Volume draws raw
aggregate volume from a zero baseline,
colored by whether the source bar closed up (or unchanged) or down. The existing
price-pane volume overlay remains on. Volume Profile, Visible Range uses raw
primary bars in the current viewport and estimates each bar's volume uniformly
across its high-low price rows; up/down volume is classified by close direction.
It defaults to 24 rows and a 70% value area. This OHLCV estimate is not a
trade-level or lower-timeframe volume reconstruction.

| Study                          | Default inputs                                    | Output                                                      |
| ------------------------------ | ------------------------------------------------- | ----------------------------------------------------------- |
| `sma`                          | Length 9                                          | Simple average of close                                     |
| `ema`                          | Length 9                                          | EMA, seeded by the first complete SMA                       |
| `hullMovingAverage`            | Length 9                                          | Reduced-lag weighted moving average overlay                 |
| `kaufmanAdaptiveMovingAverage` | ER length 10, fast 2, slow 30                     | Efficiency-ratio adaptive overlay average                   |
| `vwma`                         | Length 20                                         | Rolling close weighted by volume                            |
| `vwap`                         | None                                              | Exchange-local daily typical-price/volume overlay           |
| `pivotPointsStandard`          | None                                              | Previous exchange-local data-day P, R1–R3 and S1–S3 overlay |
| `rsi`                          | Length 14                                         | Wilder relative strength index; flat input is 50            |
| `trueStrengthIndex`            | Long 25, short 13, signal 7                       | Double-smoothed momentum and signal in a -100–100 pane      |
| `chandeMomentumOscillator`     | Length 14                                         | Symmetric gain/loss ratio in a -100–100 pane                |
| `choppinessIndex`              | Length 14                                         | Logarithmic true-range ratio in a 0–100 pane                |
| `bollingerPercentB`            | Length 20, deviation 2                            | Close position within Bollinger bands in a separate pane    |
| `macd`                         | Fast 12, slow 26, signal 9                        | MACD line, signal line and histogram                        |
| `ppo`                          | Fast 12, slow 26, signal 9                        | Percentage EMA difference, signal and histogram             |
| `trix`                         | Length 18, signal 9                               | Triple EMA percentage change and signal                     |
| `awesomeOscillator`            | Fast 5, slow 34                                   | Median-price SMA difference in a zero-centered histogram    |
| `chaikinOscillator`            | Fast 3, slow 10                                   | Fast/slow EMA difference of Accumulation/Distribution Line  |
| `chaikinVolatility`            | Length 10, ROC length 10                          | Percentage change of EMA-smoothed high-low range            |
| `chaikinMoneyFlow`             | Length 20                                         | Rolling money-flow ratio in a signed pane                   |
| `elderForceIndex`              | Length 13                                         | EMA-smoothed close change multiplied by volume              |
| `bollingerBands`               | Length 20, deviation 2                            | SMA basis and upper/lower bands using population deviation  |
| `bollingerBandwidth`           | Length 20, deviation 2                            | Band width as a percentage of its middle band               |
| `donchianChannels`             | Length 20                                         | Rolling highest high, lowest low and midpoint overlay       |
| `ichimokuCloud`                | Conversion 9, base 26, Span B 52, displacement 26 | Tenkan, Kijun, forward cloud and lagging close overlay      |
| `volumeProfileVisibleRange`    | Rows 24, value area 70%                           | Visible raw OHLCV volume-at-price estimate with POC/VA      |
| `supertrend`                   | ATR 10, multiplier 3                              | ATR-based trailing trend overlay                            |
| `parabolicSar`                 | Step 0.02, maximum 0.2                            | Trend-following stop and reversal overlay                   |
| `keltnerChannels`              | EMA 20, ATR 10, multiplier 2                      | EMA basis with ATR-width upper/lower bands                  |
| `volume`                       | None                                              | Separate up/down volume histogram                           |
| `stochastic`                   | Lookback 14, %K 3, %D 3                           | Smoothed %K and %D in a 0–100 pane                          |
| `stochasticRsi`                | RSI 14, Stoch 14, K/D 3/3                         | Stochastic RSI %K and %D in a 0–100 pane                    |
| `aroon`                        | Length 25                                         | Aroon Up/Down in a 0–100 pane with 30/70 guides             |
| `williamsR`                    | Length 14                                         | Williams %R in a fixed -100–0 pane                          |
| `atr`                          | Length 14                                         | Wilder-smoothed Average True Range                          |
| `ultimateOscillator`           | Short 7, medium 14, long 28                       | Weighted buying-pressure ratios in a 0–100 pane             |
| `averageDirectionalIndex`      | Length 14                                         | ADX, +DI and −DI in a 0–100 pane with a 25 guide            |
| `vortex`                       | Length 14                                         | +VI/−VI movement ratios with a 1.0 guide                    |
| `cci`                          | Length 20                                         | Typical Price deviation from its mean in CCI units          |
| `roc`                          | Length 12                                         | Percent change from the close `Length` bars earlier         |
| `mfi`                          | Length 14                                         | Volume-weighted money flow in a 0–100 pane                  |
| `obv`                          | None                                              | Cumulative volume by close direction                        |
| `priceVolumeTrend`             | None                                              | Cumulative volume weighted by percentage close change       |
| `accumulationDistribution`     | None                                              | Cumulative volume weighted by close location in each bar    |

Ichimoku Cloud calculates Tenkan-sen, Kijun-sen, Senkou Span A/B and Chikou
Span from source OHLC bars. Senkou spans project forward by the configured
displacement and the close-based Chikou line projects backward. The cloud uses
translucent bullish/bearish fills and is clipped to the current plot without
creating bars or changing the viewport.

Bollinger %B reports `(close - lowerBand) / (upperBand - lowerBand)` using a
20-bar population-standard-deviation band by default. A flat band returns 0.5;
the separate pane marks 0 and 1 and keeps values outside those guides visible.

Bollinger Bandwidth reports `100 × (upperBand - lowerBand) / middleBand`, using
the same 20-bar, 2-deviation population bands by default. Flat bands return 0;
windows whose middle band is zero remain blank. Its separate pane includes zero.

Percentage Price Oscillator (PPO) expresses the fast/slow EMA difference as a
percentage of the slow EMA. It defaults to lengths 12/26/9 for fast, slow and
signal; the signed pane includes a zero baseline and leaves values blank while
EMAs warm up or when the slow EMA is zero.

True Strength Index (TSI) double-smooths close momentum and absolute momentum,
then divides the former by the latter. It defaults to long/short/signal lengths
25/13/7, returns 0 for a flat denominator, and marks zero and ±25 on a fixed
-100 to 100 pane.

Chande Momentum Oscillator compares the sum of gains and losses over 14 close
changes, scaled by their combined sum. It ranges from -100 to 100, returns zero
when the window is flat, and marks zero and ±50 on a fixed signed pane.

Choppiness Index compares summed true range with the full high-low span across
14 bars using a logarithmic ratio. It uses a fixed 0–100 pane with 38.2 and 61.8
guides; a flat range or invalid OHLC window remains blank.

TRIX applies three consecutive EMAs to close, then reports the one-bar
percentage change of the final EMA. It defaults to an 18-bar EMA length and a
9-bar signal EMA; invalid close data restarts all stages and signal warm-up.

Awesome Oscillator subtracts the 34-bar simple average of median price
`(high + low) / 2` from its 5-bar average. The separate histogram uses zero as
its baseline; invalid OHLC windows remain blank until both averages warm up.

Stochastic Oscillator compares each close with the highest high and lowest low
in its lookback window. %K is the raw range position smoothed over its own
period; %D is a further simple average of %K. The pane marks the 20 and 80
reference levels. If a lookback window has invalid OHLC data, its output is
blank; a flat high/low range produces a neutral raw value of 50.

Stochastic RSI applies a stochastic range to Wilder RSI, then smooths %K and %D.
It defaults to RSI/stochastic lengths 14/14 and K/D smoothing 3/3; a flat RSI
range produces neutral 50, and the separate pane marks 20 and 80.

Volume Weighted Moving Average uses `sum(close × volume) / sum(volume)` over
its lookback window. It defaults to 20 bars; windows with invalid closes,
negative or invalid volume, or zero total volume remain blank until a complete
valid window is available.

VWAP weights typical price `(high + low + close) / 3` by volume. In Regular
mode it resets at the regular session open; in Extended mode it uses
`SymbolInfo.extendedSession` when provided. Reset occurs in the first display
bar whose interval bucket contains the open (for example, a 1h bar starting at
09:00 contains a 09:30 open). Missing/invalid schedules and 24x7 feeds use
exchange-local date boundaries; static data falls back to UTC. Zero-volume bars
keep the current value, while invalid bars do not change the cumulative total.

Pivot Points Standard groups bars by `IndicatorCalculationContext.timeZone`
(UTC when omitted), then calculates the next data day's seven levels from the
previous day's high, low and last valid close. It draws P, R1–R3 and S1–S3 on
the price pane; the first loaded day remains blank and invalid HLC bars are
ignored.

Hull Moving Average combines a half-length WMA and full-length WMA, then
smooths their doubled difference with a square-root-length WMA. Component
lengths use nearest-integer rounding; the default length is 9.

Kaufman's Adaptive Moving Average seeds with a 10-bar SMA, then adjusts its
smoothing from the ratio of net price change to total movement. Fast/slow
lengths default to 2/30; invalid closes restart the seed warm-up.

Aroon Up and Down measure how many bars have elapsed since the most recent
rolling high and low. The default length is 25 (26 bars including the current
bar); the fixed 0–100 pane marks the 30 and 70 levels.

Average True Range uses the largest of the current high-low range and its gaps
from the previous close. Its first value is the average of a complete period of
True Range values; later values use Wilder smoothing. After invalid OHLC data,
the indicator restarts its warm-up from the next valid bar.

Ultimate Oscillator combines buying-pressure/true-range ratios over 7, 14 and
28 bars with weights 4, 2 and 1. Its fixed 0–100 pane marks 30 and 70; flat
windows contribute a zero ratio and invalid OHLC restarts all three windows.

Average Directional Index (ADX) smooths positive and negative directional
movement and true range with Wilder's method. It displays +DI, −DI and ADX on a
fixed 0–100 axis with a 25 trend-strength guide; invalid OHLC resets its seed.

Vortex Indicator divides rolling positive and negative high/low movement sums
by the matching true-range sum. It defaults to 14 bars, needs a prior valid bar
for movement, and marks the 1.0 level in its separate pane.

Commodity Channel Index uses Typical Price (high + low + close) / 3 and
normalizes its difference from the period average by mean absolute deviation
and the 0.015 constant. A flat window returns 0. The pane marks -100 and 100;
CCI values beyond those levels remain visible.

Rate of Change compares the current close with the close `Length` bars earlier
and reports the percentage change. Its pane includes a zero baseline for
negative and positive momentum; a zero or invalid reference close produces no
value.

Money Flow Index classifies volume-weighted Typical Price as positive or
negative according to whether Typical Price rose or fell. The pane ranges from
0 to 100 and marks 20 and 80; when both directional flow sums are zero, MFI is 50.

Parabolic SAR initializes its trend from the first two closes, advances toward
the trend extreme using the acceleration factor and reverses when price crosses
the SAR. After invalid OHLC data, it reinitializes from the next two valid bars.

Keltner Channels use an EMA of close as their center and add or subtract the
configured multiple of Wilder ATR for their outer bands. All three lines share
the price scale and remain blank until both EMA and ATR are available.

On-Balance Volume starts at zero, adds volume when the close rises, subtracts it
when the close falls, and holds its value when unchanged. Invalid close or
volume values leave a gap; the next valid bar resumes from the retained total.

Price Volume Trend starts at zero and adds volume multiplied by the close's
percentage change from the previous close. Invalid close/volume bars retain the
running total and rebase the next valid close; a zero reference close creates
a gap for that change. Overflow resets the series to zero.

Donchian Channels plot the highest high and lowest low of the current lookback
window, plus their midpoint. All three lines share the price scale; windows
with invalid high/low values remain blank until a complete valid window returns.

Supertrend builds upper and lower bands around the bar midpoint using ATR. Its
active band trails while the trend continues and reverses when close crosses
the opposite band. It defaults to ATR length 10 and multiplier 3; invalid data
restarts ATR warm-up and trend initialization.

Accumulation/Distribution Line adds each bar's volume weighted by its close
location multiplier, `((close - low) - (high - close)) / (high - low)`. A flat
range contributes zero. Invalid OHLCV bars leave a gap and preserve the running
total; its separate pane includes a zero baseline.

Chaikin Oscillator subtracts the slow EMA of Accumulation/Distribution Line
from its fast EMA. It defaults to lengths 3 and 10, uses full-period SMA seeds,
and marks zero as the center line. Invalid ADL bars restart both EMA warm-ups.

Chaikin Volatility measures the percentage change of a 10-period EMA of the
high-low range against its value 10 bars earlier. Invalid ranges restart warm-up;
a zero reference EMA produces a gap. Its signed pane includes a zero baseline.

Chaikin Money Flow (CMF) uses the close-location multiplier for each bar,
multiplies it by volume, then divides the rolling sum by rolling volume. Its
default length is 20; flat ranges contribute zero flow, and invalid or
zero-volume windows leave gaps. The signed pane includes a zero baseline.

Elder's Force Index multiplies each close-to-close price change by current
volume, then smooths the result with a 13-period EMA. The separate pane includes
a zero baseline; invalid price or volume inputs restart its EMA warm-up.

Williams %R compares the current close with the highest high and lowest low in
its lookback. A flat range returns -50; invalid OHLC windows leave gaps until a
complete valid window is available. The pane marks -80 and -20 on a fixed
-100-to-0 axis.

Indicators calculate over the current interval's aggregated raw OHLCV bars,
independent of the selected chart style. Values before the required warm-up
are blank. Datafeed revisions and history loading recalculate affected values.

## BUILT-IN INDICATORS

The library exports `BUILTIN_INDICATORS`, a `readonly` tuple of all built-in
`IndicatorDefinition` objects, from the package root:

```tsx
import { BUILTIN_INDICATORS } from 'trading-chart-pro'

for (const definition of BUILTIN_INDICATORS) {
  console.log(definition.id, definition.name, definition.pane)
}
```

The tuple contains one definition per row of the table above, in this order:
`sma`, `ema`, `hullMovingAverage`, `kaufmanAdaptiveMovingAverage`, `vwma`,
`vwap`, `pivotPointsStandard`, `rsi`, `trueStrengthIndex`,
`chandeMomentumOscillator`, `choppinessIndex`, `ultimateOscillator`, `macd`,
`ppo`, `trix`, `awesomeOscillator`, `chaikinOscillator`, `chaikinVolatility`,
`chaikinMoneyFlow`, `bollingerBands`, `bollingerPercentB`,
`bollingerBandwidth`, `donchianChannels`, `ichimokuCloud`,
`volumeProfileVisibleRange`, `volume`, `stochastic`, `stochasticRsi`,
`williamsR`, `aroon`, `atr`, `averageDirectionalIndex`, `vortex`, `supertrend`,
`keltnerChannels`, `cci`, `roc`, `elderForceIndex`, `mfi`, `obv`,
`priceVolumeTrend`, `accumulationDistribution`, `parabolicSar` — 43 definitions
in total. This is the default study list; it is always merged with whatever you
pass through `indicatorDefinitions` (custom definitions with matching ids
replace the built-ins).

## Indicator types and API

All types below are exported from the package root. The core indicator types
live in `src/components/TradingChart/indicators/types.ts`; the template types
live in `src/components/TradingChart/indicatorTemplates.ts`.

### `IndicatorInput`

One numeric, editable input of an indicator, shown in the indicator settings
dialog.

```ts
interface IndicatorInput {
  id: string
  name: string
  default: number
  min: number
  max: number
  step: number
}
```

| Field     | Type     | Description                                                                 |
| --------- | -------- | --------------------------------------------------------------------------- |
| `id`      | `string` | Input key used in `IndicatorConfig.inputs` and `calculate` inputs.          |
| `name`    | `string` | Display label in the settings dialog.                                       |
| `default` | `number` | Initial value; must lie within `[min, max]`.                                |
| `min`     | `number` | Lower clamp; must be `<= max`.                                              |
| `max`     | `number` | Upper clamp.                                                                |
| `step`    | `number` | Value increment; must be `> 0`. Configured values snap onto `min + n·step`. |

### `IndicatorPlot`

One rendered series of an indicator.

```ts
interface IndicatorPlot {
  id: string
  name: string
  type: 'line' | 'histogram'
  color: string
}
```

| Field   | Type                    | Description                                                     |
| ------- | ----------------------- | --------------------------------------------------------------- |
| `id`    | `string`                | Plot key, matched against the keys of `IndicatorPoint.values`.  |
| `name`  | `string`                | Legend name.                                                    |
| `type`  | `'line' \| 'histogram'` | Rendering style. Histograms draw from the pane's zero baseline. |
| `color` | `string`                | Nonempty CSS color string.                                      |

### `IndicatorPoint`

One timestamped output value set, one per input bar.

```ts
interface IndicatorPoint {
  time: number
  values: Record<string, number | null>
}
```

| Field    | Type                             | Description                                                     |
| -------- | -------------------------------- | --------------------------------------------------------------- |
| `time`   | `number`                         | Bar timestamp in milliseconds; must equal the input bar's time. |
| `values` | `Record<string, number \| null>` | Plot id → finite number or `null` (blank before warm-up).       |

Every key in `values` that is not a declared plot id is ignored by the renderer;
every declared plot id must be present in each point (use `null` for blanks).

### `IndicatorCalculationContext`

Optional metadata made available to indicator calculations.

```ts
interface IndicatorCalculationContext {
  /** Exchange timezone used for session/day boundaries. */
  timeZone?: string
  /** Resolved symbol session schedule, for example `0930-1600:23456`. */
  session?: string
  /** Current chart session mode. */
  sessionMode?: 'regular' | 'extended'
  /** Duration of the displayed bar bucket in milliseconds. */
  intervalDurationMs?: number
}
```

| Field                | Type                                   | Description                                                                                                    |
| -------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `timeZone`           | `string \| undefined`                  | IANA timezone used by day/session-aware studies such as VWAP and Pivot Points. Falls back to UTC when omitted. |
| `session`            | `string \| undefined`                  | Session schedule string, for example `0930-1600:23456`.                                                        |
| `sessionMode`        | `'regular' \| 'extended' \| undefined` | Current chart session mode.                                                                                    |
| `intervalDurationMs` | `number \| undefined`                  | Duration of the displayed bar bucket in milliseconds.                                                          |

### `IndicatorDefinition`

The full description of an indicator, built-in or custom.

```ts
interface IndicatorDefinition {
  id: string
  name: string
  shortName: string
  pane: 'overlay' | 'separate'
  inputs: readonly IndicatorInput[]
  plots: readonly IndicatorPlot[]
  calculate: (
    bars: readonly Bar[],
    inputs: Readonly<Record<string, number>>,
    context?: IndicatorCalculationContext,
  ) => readonly IndicatorPoint[]
}
```

| Field       | Type                                                    | Description                                                                                                                        |
| ----------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `id`        | `string`                                                | Unique identifier matching `/^[a-zA-Z][a-zA-Z0-9._-]*$/`. A custom id equal to a built-in id replaces that built-in.               |
| `name`      | `string`                                                | Full display name in the indicator picker.                                                                                         |
| `shortName` | `string`                                                | Compact name shown on legend rows.                                                                                                 |
| `pane`      | `'overlay' \| 'separate'`                               | `'overlay'` draws on the price pane; `'separate'` creates its own pane with a value axis.                                          |
| `inputs`    | `readonly IndicatorInput[]`                             | Editable numeric inputs.                                                                                                           |
| `plots`     | `readonly IndicatorPlot[]`                              | Rendered series; at least one plot is required.                                                                                    |
| `calculate` | `(bars, inputs, context?) => readonly IndicatorPoint[]` | Synchronous, pure function. Must return exactly one `IndicatorPoint` per input bar, with the same `time` as the corresponding bar. |

`calculate` receives the interval's raw aggregated OHLCV `Bar[]` (`Bar` is
exported from the package root as `{ time, open, high, low, close, volume }`),
the current input values keyed by `IndicatorInput.id` (every declared input is
always present and already clamped/stepped to its configured range), and the
optional calculation context. Treat the function as pure and synchronous: it
runs on the main thread on every relevant data revision, so avoid expensive
loops for very large histories. Throwing inside `calculate` invalidates only
that indicator instance; other studies keep rendering.

### `IndicatorConfig`

One active indicator instance on a chart.

```ts
interface IndicatorConfig {
  instanceId: string
  definitionId: string
  inputs: Record<string, number>
}
```

| Field          | Type                     | Description                                                                                                                                              |
| -------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instanceId`   | `string`                 | Unique per chart instance, matching the same id pattern as definition ids. Lets the same study be added multiple times.                                  |
| `definitionId` | `string`                 | Id of the `IndicatorDefinition` to run.                                                                                                                  |
| `inputs`       | `Record<string, number>` | Input values keyed by input id. Missing or non-finite values fall back to the definition defaults; all values are clamped and snapped to the input step. |

The chart normalizes `indicators` and `defaultIndicators` props through this
shape: unknown definitions, malformed configs and duplicate `instanceId`s are
dropped silently rather than throwing.

### `IndicatorTemplateEntry`, `IndicatorTemplateRecord`, `IndicatorTemplateSummary`

Saved indicator lists ("indicator templates") are stored as these records.

```ts
interface IndicatorTemplateEntry {
  definitionId: string
  inputs: Readonly<Record<string, number>>
}

interface IndicatorTemplateSummary {
  id: string
  name: string
  updatedAt: number
  indicatorCount: number
}

interface IndicatorTemplateRecord {
  id: string
  name: string
  updatedAt: number
  indicators: readonly IndicatorTemplateEntry[]
}
```

| Type                       | Field            | Type                                | Description                                                                                                  |
| -------------------------- | ---------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `IndicatorTemplateEntry`   | `definitionId`   | `string`                            | Id of the definition to instantiate; resolved against the definitions registered on the chart at apply time. |
|                            | `inputs`         | `Readonly<Record<string, number>>`  | Saved input values keyed by input id.                                                                        |
| `IndicatorTemplateSummary` | `id`             | `string`                            | Unique template id.                                                                                          |
|                            | `name`           | `string`                            | Display name; unique (case-insensitively) across saved templates.                                            |
|                            | `updatedAt`      | `number`                            | Last-save epoch timestamp in milliseconds.                                                                   |
|                            | `indicatorCount` | `number`                            | Number of entries; templates must contain at least one.                                                      |
| `IndicatorTemplateRecord`  | `indicators`     | `readonly IndicatorTemplateEntry[]` | The saved indicator list (nonempty).                                                                         |

Applying a template creates fresh indicator instances — it stores definition
ids and input values, not `instanceId`s. Templates are stored separately from
chart layouts.

### `IndicatorTemplateStorage`

Persistence adapter for indicator templates. Provide one through the
`indicatorTemplateStorage` prop of `TradingChart`; pass `null` to disable the
template controls entirely.

```ts
interface IndicatorTemplateStorage {
  list(): Promise<readonly IndicatorTemplateSummary[]>
  get(id: string): Promise<IndicatorTemplateRecord | null>
  save(template: IndicatorTemplateRecord): Promise<void>
  delete(id: string): Promise<void>
}
```

| Method   | Parameters                          | Return type                                    | Description                                                                                                                                                                                                                     |
| -------- | ----------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `list`   | —                                   | `Promise<readonly IndicatorTemplateSummary[]>` | All saved templates, newest metadata included.                                                                                                                                                                                  |
| `get`    | `id: string`                        | `Promise<IndicatorTemplateRecord \| null>`     | One full template record, or `null` when the id is unknown.                                                                                                                                                                     |
| `save`   | `template: IndicatorTemplateRecord` | `Promise<void>`                                | Upsert by `id`. The record is validated and cloned before storing; the adapter throws on invalid records, unreadable/writable storage, unsupported schema versions, or a duplicate (case-insensitive) name on another template. |
| `delete` | `id: string`                        | `Promise<void>`                                | Remove the template with that id; unknown ids are a no-op.                                                                                                                                                                      |

### `createLocalStorageIndicatorTemplateStorage`

```ts
function createLocalStorageIndicatorTemplateStorage(
  storage: Storage,
): IndicatorTemplateStorage
```

Creates a `Storage`-backed `IndicatorTemplateStorage` adapter. The chart uses
this adapter with `window.localStorage` by default, so you only need it when
you want to construct the browser adapter explicitly (for example, for tests
or a custom `Storage` implementation).

Data is stored under the key
`trading-chart-pro:indicator-templates:v1` as a JSON envelope with
`schemaVersion: 1`; records are validated on every read, and corrupt or
unsupported data raises an error rather than being silently discarded.

```tsx
import { useEffect, useState } from 'react'
import {
  createLocalStorageIndicatorTemplateStorage,
  TradingChart,
  type IndicatorTemplateRecord,
  type IndicatorTemplateSummary,
} from 'trading-chart-pro'

// Explicit adapter over a custom Storage, plus direct reads/writes.
const storage = createLocalStorageIndicatorTemplateStorage(window.localStorage)

export function TemplateSidePanel() {
  const [templates, setTemplates] = useState<
    readonly IndicatorTemplateSummary[]
  >([])

  useEffect(() => {
    let cancelled = false
    storage.list().then((templates) => {
      if (!cancelled) setTemplates(templates)
    })
    return () => {
      cancelled = true
    }
  }, [])

  async function saveCurrentList() {
    const template: IndicatorTemplateRecord = {
      id: crypto.randomUUID(),
      name: 'Momentum set',
      updatedAt: Date.now(),
      indicators: [
        { definitionId: 'sma', inputs: { period: 50 } },
        { definitionId: 'rsi', inputs: { period: 14 } },
      ],
    }
    await storage.save(template)
    setTemplates(await storage.list())
  }

  return (
    <div>
      <button onClick={saveCurrentList}>Save current set</button>
      <ul>
        {templates.map((template) => (
          <li key={template.id}>
            {template.name} ({template.indicatorCount} indicators)
            <button onClick={() => storage.delete(template.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
```

## Custom indicators

Supply custom definitions via the `indicatorDefinitions` prop of
`TradingChart`. Consumer definitions replace built-ins with matching ids;
duplicates within the custom list are ignored — the first occurrence wins.
Invalid definitions are filtered out and never reach the chart, so a bad
definition cannot break rendering.

```tsx
import { useState } from 'react'
import {
  BUILTIN_INDICATORS,
  TradingChart,
  type Bar,
  type IndicatorCalculationContext,
  type IndicatorConfig,
  type IndicatorDefinition,
  type IndicatorPoint,
} from 'trading-chart-pro'

const closeRatio: IndicatorDefinition = {
  id: 'closeRatio',
  name: 'Close / Open Ratio',
  shortName: 'C/O',
  pane: 'separate',
  inputs: [
    { id: 'period', name: 'Period', default: 5, min: 1, max: 100, step: 1 },
  ],
  plots: [{ id: 'ratio', name: 'Ratio', type: 'line', color: '#4a90e2' }],
  calculate: (
    bars: readonly Bar[],
    inputs: Readonly<Record<string, number>>,
    _context?: IndicatorCalculationContext,
  ): readonly IndicatorPoint[] => {
    return bars.map((bar, index) => {
      const window = bars.slice(
        Math.max(0, index - inputs.period + 1),
        index + 1,
      )
      const opens = window.reduce((sum, item) => sum + item.open, 0)
      const closes = window.reduce((sum, item) => sum + item.close, 0)
      const ratio = opens === 0 ? null : closes / opens
      return { time: bar.time, values: { ratio } }
    })
  },
}

export function ChartWithCustomIndicator() {
  const [indicators, setIndicators] = useState<readonly IndicatorConfig[]>([
    {
      instanceId: 'closeRatio-main',
      definitionId: 'closeRatio',
      inputs: { period: 10 },
    },
  ])
  return (
    <div style={{ height: 760 }}>
      <TradingChart
        indicatorDefinitions={[closeRatio]}
        defaultIndicators={indicators}
        onIndicatorsChange={setIndicators}
        indicators={indicators}
      />
    </div>
  )
}
```

The same mechanism can override a built-in by reusing its id. The new
definition's inputs and plots fully replace the built-in's:

```tsx
import {
  BUILTIN_INDICATORS,
  TradingChart,
  type IndicatorDefinition,
} from 'trading-chart-pro'

const widerRsi: IndicatorDefinition = {
  ...BUILTIN_INDICATORS.find(({ id }) => id === 'rsi')!,
  id: 'rsi',
  inputs: [
    { id: 'period', name: 'Length', default: 21, min: 2, max: 200, step: 1 },
  ],
}

export function Chart() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart indicatorDefinitions={[widerRsi]} />
    </div>
  )
}
```

## Controlling indicators from React

Use `defaultIndicators` for initial (uncontrolled) studies, or control the
active list with `indicators` and `onIndicatorsChange`:

```tsx
import { useState } from 'react'
import { TradingChart, type IndicatorConfig } from 'trading-chart-pro'

export function Chart() {
  const [indicators, setIndicators] = useState<readonly IndicatorConfig[]>([
    { instanceId: 'sma-main', definitionId: 'sma', inputs: { period: 20 } },
    { instanceId: 'rsi-main', definitionId: 'rsi', inputs: { period: 14 } },
  ])
  return (
    <div style={{ height: 760 }}>
      <TradingChart
        indicators={indicators}
        onIndicatorsChange={setIndicators}
      />
    </div>
  )
}
```

Each active instance needs a unique `instanceId` and a `definitionId` that
resolves against the merged definition list (`BUILTIN_INDICATORS` plus
`indicatorDefinitions`). Input values outside an input's `min`/`max` range are
clamped, and values are snapped onto `min + n × step` (rounded to the
precision of `min`/`step`), so the values the chart reports back through
`onIndicatorsChange` are always normalized. When only `defaultIndicators` is
given, the chart manages the instance list internally and still reports every
change through `onIndicatorsChange`.

## Indicator templates

Select **Indicator templates** to save the current nonempty indicator list,
apply a saved list, rename a template or delete it. Templates store definition
ids and input values, so applying one creates fresh indicator instances and
uses definitions registered by the current chart. Templates are stored
separately from chart layouts.

By default the chart resolves a storage adapter through the
`indicatorTemplateStorage` prop (`IndicatorTemplateStorage | null | undefined`):

- `undefined` (omitted) — use browser `localStorage` through
  `createLocalStorageIndicatorTemplateStorage`; on servers, or when
  `localStorage` is unavailable, template controls are disabled.
- `null` — disable template controls entirely.
- an adapter — all template persistence goes through your implementation,
  enabling application-managed backends such as an HTTP API.

```tsx
import { TradingChart, type IndicatorTemplateStorage } from 'trading-chart-pro'

// Application-managed persistence, for example backed by an HTTP API.
const remoteStorage: IndicatorTemplateStorage = {
  async list() {
    return fetch('/api/indicator-templates').then((response) => response.json())
  },
  async get(id) {
    return fetch(`/api/indicator-templates/${id}`).then((response) =>
      response.json(),
    )
  },
  async save(template) {
    await fetch(`/api/indicator-templates/${template.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(template),
    })
  },
  async delete(id) {
    await fetch(`/api/indicator-templates/${id}`, { method: 'DELETE' })
  },
}

export function Chart() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart indicatorTemplateStorage={remoteStorage} />
    </div>
  )
}
```

Because `save` is validated before persisting, implement it atomically from
the caller's perspective: if it rejects, the previous stored state must remain
intact. Template names are unique case-insensitively, and a save that collides
with another template's name fails.
