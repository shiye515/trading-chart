import type { Bar } from './model.js'
import type { Interval } from './intervals.js'

/** Source granularity. The chart builds every display interval from minutes. */
export interface DatafeedConfiguration {
  baseInterval: '1m'
  /** Opt in to event markers attached to interval bars. */
  supportsMarks?: boolean
  /** Opt in to event markers displayed above the time axis. */
  supportsTimescaleMarks?: boolean
}

/** Visible UTC time range queried for event markers. */
export interface MarkRequest {
  /** Inclusive start in UTC milliseconds. */
  from: number
  /** Exclusive end in UTC milliseconds. */
  to: number
  /** Current chart interval used to align bar markers. */
  interval: Interval
}

/** Event marker attached to the open time of a displayed bar. */
export interface ChartMark {
  /** Stable identifier unique within the returned range. */
  id: string
  /** Bar open timestamp in UTC milliseconds. */
  time: number
  /** One or two characters displayed inside the marker. */
  label: string
  /** CSS color used for the marker fill. */
  color: string
  /** Plain text lines shown in event details. */
  text: readonly string[]
}

export type TimescaleMarkShape = 'circle' | 'square' | 'diamond' | 'triangle'

/** Event marker displayed in the strip above the time axis. */
export interface TimescaleMark {
  /** Stable identifier unique within the returned range. */
  id: string
  /** Event timestamp in UTC milliseconds. */
  time: number
  /** One or two characters displayed inside the marker. */
  label: string
  /** CSS color used for the marker. */
  color: string
  /** Geometric marker style. */
  shape: TimescaleMarkShape
  /** Plain text lines shown in event details. */
  tooltip: readonly string[]
}

/** A symbol offered by a datafeed. */
export interface SymbolSearchResult {
  /** Unique key accepted by resolveSymbol. */
  symbol: string
  description: string
  exchange: string
  type: string
}

/** Resolved metadata. The minimum price increment is minMove / priceScale. */
export interface SymbolInfo extends SymbolSearchResult {
  timezone: string
  session: string
  /** Optional extended-hours weekly session schedule, using the same syntax. */
  extendedSession?: string
  /** Positive integer price denominator. */
  priceScale: number
  /** Positive integer number of units per tick. */
  minMove: number
}

/** A half-open window of bar open times, in UTC milliseconds. */
export interface HistoryRequest {
  /** Inclusive start. */
  from: number
  /** Exclusive end. */
  to: number
  /** Positive minimum count. Include earlier bars if the window is too short. */
  countBack: number
}

/** One page of minute history. */
export interface HistoryResult {
  /** Available minutes plus backfill in ascending order; empty when none are available. */
  bars: readonly Bar[]
  /** True when no earlier history exists; may be true with an empty bars array. */
  noData: boolean
}

/** Live stream state reported by an optional Datafeed subscription callback. */
export type DatafeedStreamStatus = 'connected' | 'disconnected'

/** A source of historical and live one-minute OHLCV bars. */
export interface Datafeed {
  /** Resolve when the source is ready to accept requests. */
  onReady(): Promise<DatafeedConfiguration>
  /** Return matching symbols, or an empty array when none match. */
  searchSymbols(query: string): Promise<readonly SymbolSearchResult[]>
  /** Resolve a unique symbol key or reject an unknown key. */
  resolveSymbol(symbol: string): Promise<SymbolInfo>
  /** Return finite OHLCV values aligned to UTC minute boundaries. */
  getBars(info: SymbolInfo, request: HistoryRequest): Promise<HistoryResult>
  /** Return events attached to displayed bar opens in the requested range. */
  getMarks?(
    info: SymbolInfo,
    request: MarkRequest,
  ): Promise<readonly ChartMark[]>
  /** Return events anchored anywhere in the requested time-axis range. */
  getTimescaleMarks?(
    info: SymbolInfo,
    request: MarkRequest,
  ): Promise<readonly TimescaleMark[]>
  /** Send complete snapshots replacing the latest minute or starting a new one. */
  subscribeBars(
    info: SymbolInfo,
    onBar: (bar: Bar) => void,
    subscriberId: string,
    onStatus?: (status: DatafeedStreamStatus) => void,
  ): void
  /** Stop only the subscription registered with this ID. */
  unsubscribeBars(subscriberId: string): void
}
