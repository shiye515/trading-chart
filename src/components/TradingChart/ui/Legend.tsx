import {
  forwardRef,
  useImperativeHandle,
  useState,
  type ReactElement,
} from 'react'
import {
  formatChange,
  formatCompact,
  formatValue,
  NO_VALUE,
} from '../format.js'
import type { Interval } from '../intervals.js'
import type { Bar } from '../model.js'
import type { ThemeVariables } from '../theme.js'
import { IntervalMenu } from './IntervalMenu.js'

/** What the legend shows: one bar and the close of the bar before it. */
export interface LegendValues {
  bar: Bar | null
  previousClose: number | null
}

export interface LegendHandle {
  /**
   * Shows a bar and the close before it. `null` goes back to the last bar of
   * the series.
   */
  update: (bar: Bar | null, previousClose: number | null) => void
}

export interface LegendProps {
  /** Series whose last bar is shown while nothing else is selected. */
  bars: readonly Bar[]
  /** Ticker; its first letter fills the round logo. */
  symbol: string
  /** Name of the instrument. */
  description: string
  /** Exchange or data source. */
  exchange: string
  interval: Interval
  onIntervalSelect: (interval: Interval) => void
  intervalDisabled: boolean
  variables: ThemeVariables
  pricePrecision?: number
  showOHLC?: boolean
  showChange?: boolean
  showVolume?: boolean
  touchTracking?: boolean
}

const lastValues = (bars: readonly Bar[]): LegendValues => ({
  bar: bars[bars.length - 1] ?? null,
  previousClose: bars.length > 1 ? bars[bars.length - 2].close : null,
})

const price = (value: number | undefined, precision?: number): string =>
  value === undefined ? NO_VALUE : formatValue(value, precision)

/**
 * Values of a bar and of the one before it, in the top-left corner of the
 * plot. The chart engine moves them through `LegendHandle.update` while the
 * pointer crosses the plot.
 */
export const Legend = forwardRef<LegendHandle, LegendProps>(function Legend(
  {
    bars,
    symbol,
    description,
    exchange,
    interval,
    onIntervalSelect,
    intervalDisabled,
    variables,
    pricePrecision,
    showOHLC = true,
    showChange = true,
    showVolume = true,
    touchTracking = false,
  },
  ref,
): ReactElement {
  const [values, setValues] = useState<LegendValues>(() => lastValues(bars))
  // A new series shows its own last bar, even before the first draw.
  const [seenBars, setSeenBars] = useState(bars)
  if (seenBars !== bars) {
    setSeenBars(bars)
    setValues(lastValues(bars))
  }

  useImperativeHandle(
    ref,
    () => ({
      update: (bar, previousClose) => {
        const next = bar ? { bar, previousClose } : lastValues(bars)
        setValues((current) =>
          current.bar === next.bar &&
          current.previousClose === next.previousClose
            ? current
            : next,
        )
      },
    }),
    [bars],
  )

  const { bar, previousClose } = values
  // Values take the colour of the bar itself: up when it closed at or above
  // its open.
  const direction = bar ? (bar.close >= bar.open ? 'up' : 'down') : undefined
  const change = bar && previousClose != null ? bar.close - previousClose : null
  const percent =
    change != null && previousClose ? (change / previousClose) * 100 : null

  return (
    <div
      className="tc-legend"
      data-show-ohlc={showOHLC ? 'true' : 'false'}
      data-touch-tracking={touchTracking ? 'true' : undefined}
    >
      <div className="tc-legend__row" data-direction={direction}>
        <div className="tc-legend__title">
          <span className="tc-legend__logo" aria-hidden="true">
            {symbol.trim().charAt(0).toUpperCase() || '\u00b7'}
          </span>
          <span>{description}</span>
          <span className="tc-legend__dot" aria-hidden="true">
            {'\u00b7'}
          </span>
          <IntervalMenu
            variant="legend"
            interval={interval}
            onSelect={onIntervalSelect}
            disabled={intervalDisabled}
            variables={variables}
          />
          <span className="tc-legend__dot" aria-hidden="true">
            {'\u00b7'}
          </span>
          <span>{exchange}</span>
        </div>
        {showOHLC && (
          <div className="tc-legend__field tc-legend__field--open">
            <span className="tc-legend__label">O</span>
            <span className="tc-legend__value">
              {price(bar?.open, pricePrecision)}
            </span>
          </div>
        )}
        {showOHLC && (
          <div className="tc-legend__field tc-legend__field--high">
            <span className="tc-legend__label">H</span>
            <span className="tc-legend__value">
              {price(bar?.high, pricePrecision)}
            </span>
          </div>
        )}
        {showOHLC && (
          <div className="tc-legend__field tc-legend__field--low">
            <span className="tc-legend__label">L</span>
            <span className="tc-legend__value">
              {price(bar?.low, pricePrecision)}
            </span>
          </div>
        )}
        {showOHLC && (
          <div className="tc-legend__field tc-legend__field--close">
            <span className="tc-legend__label">C</span>
            <span className="tc-legend__value">
              {price(bar?.close, pricePrecision)}
            </span>
          </div>
        )}
        {!showOHLC && (
          <div className="tc-legend__field tc-legend__field--compact-close">
            <span className="tc-legend__label">C</span>
            <span className="tc-legend__value">
              {price(bar?.close, pricePrecision)}
            </span>
          </div>
        )}
        {showChange && (
          <span className="tc-legend__value">
            {change != null && percent != null
              ? formatChange(change, percent, pricePrecision)
              : NO_VALUE}
          </span>
        )}
      </div>
      {showVolume && (
        <div className="tc-legend__row" data-direction={direction}>
          <div className="tc-legend__field tc-legend__field--volume">
            <span className="tc-legend__label">Volume</span>
            <span className="tc-legend__value">
              {bar ? formatCompact(bar.volume) : NO_VALUE}
            </span>
          </div>
        </div>
      )}
    </div>
  )
})
