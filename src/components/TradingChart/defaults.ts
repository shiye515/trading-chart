/**
 * Layout constants of the chart engine, in CSS pixels.
 *
 * Colours live in `theme.ts`; the dimensions of the shell around the plot
 * live in `styles.ts`.
 */
export const CHART_LAYOUT = {
  priceAxisWidth: 68,
  timeAxisHeight: 28,
  /** Extra row reserved above time labels while time-scale marks are visible. */
  timescaleMarkHeight: 20,
  /** Price range margins, as fractions of the plot height. */
  topMarginRatio: 0.1,
  bottomMarginRatio: 0.08,
  /** Volume histogram height, as a fraction of the plot height. */
  volumeHeightRatio: 0.2,
  /** Empty space right of the last bar after a fit, as a fraction of width. */
  rightMarginRatio: 0.08,
  /**
   * Smallest bar spacing. Candles overlap below one pixel, but a small
   * floor keeps wide time ranges (a range tab, or a switch to a shorter
   * interval) from being cut off on narrow plots.
   */
  minBarSpacing: 0.2,
  maxBarSpacing: 100,
  /** Axis label typography. */
  fontSize: 12,
  /** Candle body width as a fraction of the bar spacing. */
  bodyWidthRatio: 0.7,
} as const
