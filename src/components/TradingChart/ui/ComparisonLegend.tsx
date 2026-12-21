import {
  forwardRef,
  useImperativeHandle,
  useState,
  type ReactElement,
} from 'react'
import type { NormalizedComparisonSeries } from '../comparison.js'
import type { DatafeedStreamStatus } from '../datafeed.js'

export type ComparisonLegendStatus = 'loading' | 'ready' | 'unavailable'

export interface ComparisonLegendItem {
  symbol: string
  title: string
  color: string
  status: ComparisonLegendStatus
  streamStatus?: DatafeedStreamStatus | null
  onRetry?: () => void
  connectionError?: string | null
  historyError?: string | null
  onRetryConnection?: () => void
  onRetryHistory?: () => void
}

export interface ComparisonLegendHandle {
  update: (
    lines: readonly NormalizedComparisonSeries[],
    hoveredIndex: number | null,
  ) => void
}

export interface ComparisonLegendProps {
  items: readonly ComparisonLegendItem[]
  onRemove: (symbol: string) => void
}

function sameValues(
  left: ReadonlyMap<string, number | null>,
  right: ReadonlyMap<string, number | null>,
) {
  if (left.size !== right.size) return false
  for (const [symbol, value] of right) {
    if (left.get(symbol) !== value) return false
  }
  return true
}

const percent = (value: number | null | undefined) => {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

/** Compact entries for comparison lines sharing the primary time axis. */
export const ComparisonLegend = forwardRef<
  ComparisonLegendHandle,
  ComparisonLegendProps
>(function ComparisonLegend({ items, onRemove }, ref): ReactElement | null {
  const [values, setValues] = useState<ReadonlyMap<string, number | null>>(
    () => new Map(),
  )

  useImperativeHandle(
    ref,
    () => ({
      update: (lines, hoveredIndex) => {
        const next = new Map<string, number | null>()
        for (const item of items) {
          const line = lines.find(
            (candidate) => candidate.symbol === item.symbol,
          )
          const point =
            hoveredIndex === null
              ? line?.points.at(-1)
              : line?.points.find(
                  (candidate) => candidate.index === hoveredIndex,
                )
          next.set(item.symbol, point?.changePercent ?? null)
        }
        setValues((previous) => (sameValues(previous, next) ? previous : next))
      },
    }),
    [items],
  )

  if (items.length === 0) return null

  return (
    <div
      className="tc-comparison-legend"
      role="group"
      aria-label="Comparison symbols"
    >
      {items.map((item) => {
        const value = values.get(item.symbol)
        const displayValue =
          item.status === 'loading'
            ? 'Loading…'
            : item.status === 'unavailable'
              ? 'Unavailable'
              : percent(value)
        return (
          <div className="tc-comparison-legend__row" key={item.symbol}>
            <span
              className="tc-comparison-legend__swatch"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span className="tc-comparison-legend__name">{item.title}</span>
            <span className="tc-comparison-legend__value">{displayValue}</span>
            {item.connectionError && (
              <>
                <span
                  className="tc-comparison-legend__error-status"
                  role="status"
                >
                  {item.connectionError}
                </span>
                <button
                  type="button"
                  className="tc-comparison-legend__retry"
                  aria-label={`Retry ${item.symbol} connection`}
                  onClick={item.onRetryConnection}
                >
                  Retry
                </button>
              </>
            )}
            {item.historyError && (
              <>
                <span
                  className="tc-comparison-legend__error-status"
                  role="status"
                >
                  {item.historyError}
                </span>
                <button
                  type="button"
                  className="tc-comparison-legend__retry"
                  aria-label={`Retry ${item.symbol} history`}
                  onClick={item.onRetryHistory}
                >
                  Retry
                </button>
              </>
            )}
            {item.streamStatus === 'disconnected' && (
              <>
                <span
                  className="tc-comparison-legend__stream-status"
                  role="status"
                >
                  Live updates disconnected
                </span>
                <button
                  type="button"
                  className="tc-comparison-legend__retry"
                  aria-label={`Retry ${item.symbol} live updates`}
                  onClick={item.onRetry}
                >
                  Retry
                </button>
              </>
            )}
            <button
              type="button"
              aria-label={`Remove ${item.symbol} comparison`}
              data-tooltip={`Remove ${item.symbol} comparison`}
              onClick={() => onRemove(item.symbol)}
            >
              ×
            </button>
          </div>
        )
      })}
    </div>
  )
})
