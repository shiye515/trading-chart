# Indicators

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

Use `defaultIndicators` for initial local studies, or control the active list
with `indicators` and `onIndicatorsChange`:

```tsx
import { useState } from 'react'
import { TradingChart, type IndicatorConfig } from '@shiye515/trading-chart'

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

An `IndicatorDefinition` provides a unique id, display names, `overlay` or
`separate` placement, numeric inputs, plots and a synchronous pure `calculate`
function. It returns one timestamped `IndicatorPoint` per input bar; each
point maps plot ids to finite values or `null`. Supply custom definitions via
`indicatorDefinitions`. Invalid definitions and thrown calculations are
isolated and do not stop other studies. Calculations run on the main thread;
avoid expensive custom loops for very large histories.

Select **Indicator templates** to save the current nonempty indicator list,
apply a saved list, rename a template or delete it. Templates store definition
ids and input values, so applying one creates fresh indicator instances and
uses definitions registered by the current chart. Templates are stored
separately from chart layouts. By default the chart uses browser `localStorage`;
pass `null` to disable template controls or provide an `IndicatorTemplateStorage`
adapter for application-managed persistence. Use
`createLocalStorageIndicatorTemplateStorage(window.localStorage)` when you want
to construct the browser adapter explicitly.
