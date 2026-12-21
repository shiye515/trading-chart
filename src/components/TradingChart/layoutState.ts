import {
  createDefaultFibonacciLevels,
  MAX_FIBONACCI_LEVELS,
} from './drawings/fibonacci.js'
import type {
  DrawingObject,
  DrawingType,
  FibonacciLevelConfig,
} from './drawings/types.js'
import type { IndicatorConfig } from './indicators/types.js'
import { INTERVALS, type Interval } from './intervals.js'
import type { PriceScaleState } from './scale.js'
import { CHART_STYLES, type ChartStyle } from './seriesStyles.js'
import { isValidTimeZone } from './timeZones.js'
import type { SessionMode } from './sessions.js'
import type { ChartThemeId } from './theme.js'

export const LAYOUT_SCHEMA_VERSION = 1

export interface LayoutStateInput {
  symbol: string
  interval: Interval
  chartStyle: ChartStyle
  theme: ChartThemeId
  priceScale: PriceScaleState
  displayTimeZone: string
  sessionMode: SessionMode
  showOHLC: boolean
  showChange: boolean
  showVolume: boolean
  showVolumeOverlay: boolean
  showHorizontalGrid: boolean
  showVerticalGrid: boolean
  showLastPriceLine: boolean
  indicators: readonly IndicatorConfig[]
  drawings: readonly DrawingObject[]
  comparisonSymbols?: readonly string[]
  indicatorPaneHeightRatios?: readonly number[]
}

export interface LayoutState extends LayoutStateInput {
  schemaVersion: typeof LAYOUT_SCHEMA_VERSION
  comparisonSymbols: readonly string[]
}

const CHART_STYLE_IDS = new Set<string>(CHART_STYLES.map(({ id }) => id))
const PRICE_SCALE_MODES = new Set(['regular', 'percent', 'indexed100', 'log'])
const PRICE_SCALE_SIDES = new Set(['left', 'right'])
const DRAWING_TYPES = new Set<DrawingType>([
  'trendLine',
  'horizontalLine',
  'horizontalRay',
  'verticalLine',
  'crossLine',
  'extendedLine',
  'parallelChannel',
  'pitchfork',
  'trianglePattern',
  'headAndShouldersPattern',
  'doubleTopBottomPattern',
  'elliottImpulseWave',
  'elliottCorrectionWave',
  'fibonacciExtension',
  'ray',
  'rectangle',
  'ellipse',
  'fibonacciFan',
  'fibonacciTimeZones',
  'fibonacciRetracement',
  'text',
  'priceRange',
  'datePriceRange',
  'anchoredVwap',
  'fixedRangeVolumeProfile',
  'longPosition',
  'shortPosition',
  'starMarker',
  'flagMarker',
  'circleMarker',
  'arrowMarker',
])

export class LayoutStateError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LayoutStateError'
  }
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new LayoutStateError(message)
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function parsePriceScale(value: unknown): PriceScaleState {
  const scale = record(value)
  assert(
    scale &&
      typeof scale.mode === 'string' &&
      PRICE_SCALE_MODES.has(scale.mode) &&
      typeof scale.side === 'string' &&
      PRICE_SCALE_SIDES.has(scale.side) &&
      typeof scale.inverted === 'boolean',
    'Saved layout has invalid price scale settings.',
  )
  let manualRange: PriceScaleState['manualRange'] = null
  if (scale.manualRange !== null) {
    const range = record(scale.manualRange)
    assert(
      range && finite(range.min) && finite(range.max) && range.min < range.max,
      'Saved layout has an invalid manual price range.',
    )
    manualRange = { min: range.min, max: range.max }
  }
  return {
    mode: scale.mode as PriceScaleState['mode'],
    side: scale.side as PriceScaleState['side'],
    inverted: scale.inverted,
    manualRange,
  }
}

function parseIndicators(value: unknown): IndicatorConfig[] {
  assert(Array.isArray(value), 'Saved layout has an invalid indicator list.')
  const ids = new Set<string>()
  return value.map((raw) => {
    const indicator = record(raw)
    const inputs = indicator && record(indicator.inputs)
    assert(
      indicator &&
        typeof indicator.instanceId === 'string' &&
        indicator.instanceId.trim() &&
        !ids.has(indicator.instanceId) &&
        typeof indicator.definitionId === 'string' &&
        indicator.definitionId.trim() &&
        inputs &&
        Object.entries(inputs).every(
          ([id, input]) => id.length > 0 && finite(input),
        ),
      'Saved layout has an invalid indicator configuration.',
    )
    ids.add(indicator.instanceId)
    return {
      instanceId: indicator.instanceId,
      definitionId: indicator.definitionId,
      inputs: { ...inputs } as Record<string, number>,
    }
  })
}

function parseFibonacciLevels(value: unknown): FibonacciLevelConfig[] {
  if (value === undefined) return createDefaultFibonacciLevels()
  assert(
    Array.isArray(value) && value.length <= MAX_FIBONACCI_LEVELS,
    'Saved layout has an invalid Fibonacci level list.',
  )
  return value.map((raw) => {
    const level = record(raw)
    assert(
      level &&
        finite(level.coefficient) &&
        typeof level.visible === 'boolean' &&
        typeof level.label === 'string' &&
        (level.color === null ||
          (typeof level.color === 'string' && level.color.trim().length > 0)),
      'Saved layout has an invalid Fibonacci level.',
    )
    return {
      coefficient: level.coefficient,
      visible: level.visible,
      label: level.label,
      color: level.color as string | null,
    }
  })
}

function parseDrawings(value: unknown): DrawingObject[] {
  assert(Array.isArray(value), 'Saved layout has an invalid drawing list.')
  const ids = new Set<string>()
  return value.map((raw) => {
    const drawing = record(raw)
    const style = drawing && record(drawing.style)
    assert(
      drawing &&
        typeof drawing.id === 'string' &&
        drawing.id.trim() &&
        !ids.has(drawing.id) &&
        typeof drawing.type === 'string' &&
        DRAWING_TYPES.has(drawing.type as DrawingType) &&
        Array.isArray(drawing.anchors) &&
        style &&
        typeof style.color === 'string' &&
        style.color.trim() &&
        finite(style.lineWidth) &&
        style.lineWidth > 0 &&
        typeof drawing.locked === 'boolean' &&
        typeof drawing.hidden === 'boolean',
      'Saved layout has an invalid drawing object.',
    )
    assert(
      drawing.type === 'text'
        ? typeof drawing.text === 'string' && drawing.text.trim().length > 0
        : drawing.text === undefined,
      'Saved layout has invalid text annotation content.',
    )
    const expectedAnchorCount =
      drawing.type === 'elliottCorrectionWave'
        ? 4
        : drawing.type === 'elliottImpulseWave'
          ? 6
          : drawing.type === 'headAndShouldersPattern'
            ? 5
            : drawing.type === 'parallelChannel' ||
                drawing.type === 'pitchfork' ||
                drawing.type === 'trianglePattern' ||
                drawing.type === 'doubleTopBottomPattern' ||
                drawing.type === 'fibonacciExtension'
              ? 3
              : drawing.type === 'fixedRangeVolumeProfile'
                ? 2
                : drawing.type === 'horizontalLine' ||
                    drawing.type === 'horizontalRay' ||
                    drawing.type === 'verticalLine' ||
                    drawing.type === 'crossLine' ||
                    drawing.type === 'text' ||
                    drawing.type === 'anchoredVwap' ||
                    drawing.type === 'starMarker' ||
                    drawing.type === 'flagMarker' ||
                    drawing.type === 'circleMarker' ||
                    drawing.type === 'arrowMarker'
                  ? 1
                  : 2
    assert(
      drawing.anchors.length === expectedAnchorCount,
      'Saved layout has the wrong number of drawing anchors.',
    )
    const anchors = drawing.anchors.map((rawAnchor) => {
      const anchor = record(rawAnchor)
      assert(
        anchor && finite(anchor.time) && finite(anchor.price),
        'Saved layout has an invalid drawing anchor.',
      )
      return { time: anchor.time, price: anchor.price }
    })
    assert(
      drawing.type === 'fibonacciRetracement' ||
        drawing.fibLevels === undefined,
      'Saved layout has Fibonacci levels on a different drawing type.',
    )
    const fibLevels =
      drawing.type === 'fibonacciRetracement'
        ? parseFibonacciLevels(drawing.fibLevels)
        : undefined
    ids.add(drawing.id)
    return {
      id: drawing.id,
      type: drawing.type as DrawingType,
      anchors,
      style: { color: style.color, lineWidth: style.lineWidth },
      ...(drawing.type === 'text' ? { text: drawing.text as string } : {}),
      ...(fibLevels === undefined ? {} : { fibLevels }),
      locked: drawing.locked,
      hidden: drawing.hidden,
    }
  })
}

function parseComparisonSymbols(value: unknown): string[] {
  if (value === undefined) return []
  assert(
    Array.isArray(value) &&
      value.every((symbol) => typeof symbol === 'string' && symbol.trim()) &&
      new Set(value).size === value.length,
    'Saved layout has an invalid comparison symbol list.',
  )
  return [...value]
}

function parseIndicatorPaneHeightRatios(value: unknown): number[] | undefined {
  if (value === undefined) return undefined
  assert(
    Array.isArray(value) &&
      value.length <= 16 &&
      value.every((ratio) => finite(ratio) && ratio > 0 && ratio < 1),
    'Saved layout has invalid indicator pane height ratios.',
  )
  return [...value]
}

function parsePayload(value: unknown): LayoutState {
  const payload = record(value)
  assert(
    payload && payload.schemaVersion === LAYOUT_SCHEMA_VERSION,
    'Saved layout uses an unsupported version.',
  )
  assert(
    typeof payload.symbol === 'string' &&
      payload.symbol.trim() &&
      typeof payload.interval === 'string' &&
      INTERVALS.includes(payload.interval as Interval) &&
      typeof payload.chartStyle === 'string' &&
      CHART_STYLE_IDS.has(payload.chartStyle) &&
      (payload.theme === 'light' || payload.theme === 'dark') &&
      typeof payload.displayTimeZone === 'string' &&
      (payload.displayTimeZone === 'Exchange' ||
        payload.displayTimeZone === 'UTC' ||
        isValidTimeZone(payload.displayTimeZone)) &&
      (payload.sessionMode === 'regular' ||
        payload.sessionMode === 'extended') &&
      typeof payload.showOHLC === 'boolean' &&
      typeof payload.showChange === 'boolean' &&
      typeof payload.showVolume === 'boolean' &&
      (typeof payload.showVolumeOverlay === 'undefined' ||
        typeof payload.showVolumeOverlay === 'boolean') &&
      (typeof payload.showHorizontalGrid === 'undefined' ||
        typeof payload.showHorizontalGrid === 'boolean') &&
      (typeof payload.showVerticalGrid === 'undefined' ||
        typeof payload.showVerticalGrid === 'boolean') &&
      (typeof payload.showLastPriceLine === 'undefined' ||
        typeof payload.showLastPriceLine === 'boolean'),
    'Saved layout has invalid chart settings.',
  )
  const indicatorPaneHeightRatios = parseIndicatorPaneHeightRatios(
    payload.indicatorPaneHeightRatios,
  )
  return {
    schemaVersion: LAYOUT_SCHEMA_VERSION,
    symbol: payload.symbol,
    interval: payload.interval as Interval,
    chartStyle: payload.chartStyle as ChartStyle,
    theme: payload.theme as ChartThemeId,
    priceScale: parsePriceScale(payload.priceScale),
    displayTimeZone: payload.displayTimeZone,
    sessionMode: payload.sessionMode as SessionMode,
    showOHLC: payload.showOHLC,
    showChange: payload.showChange,
    showVolume: payload.showVolume,
    showVolumeOverlay: payload.showVolumeOverlay !== false,
    showHorizontalGrid: payload.showHorizontalGrid !== false,
    showVerticalGrid: payload.showVerticalGrid !== false,
    showLastPriceLine: payload.showLastPriceLine !== false,
    indicators: parseIndicators(payload.indicators),
    drawings: parseDrawings(payload.drawings),
    comparisonSymbols: parseComparisonSymbols(payload.comparisonSymbols),
    ...(indicatorPaneHeightRatios === undefined
      ? {}
      : { indicatorPaneHeightRatios }),
  }
}

/** Serialize only stable chart-owned state; source bars and viewport are excluded. */
export function serializeLayoutState(state: LayoutStateInput): string {
  const payload = parsePayload({
    schemaVersion: LAYOUT_SCHEMA_VERSION,
    symbol: state.symbol,
    interval: state.interval,
    chartStyle: state.chartStyle,
    theme: state.theme,
    priceScale: state.priceScale,
    displayTimeZone: state.displayTimeZone,
    sessionMode: state.sessionMode,
    showOHLC: state.showOHLC,
    showChange: state.showChange,
    showVolume: state.showVolume,
    showVolumeOverlay: state.showVolumeOverlay,
    showHorizontalGrid: state.showHorizontalGrid,
    showVerticalGrid: state.showVerticalGrid,
    showLastPriceLine: state.showLastPriceLine,
    indicators: state.indicators,
    drawings: state.drawings,
    comparisonSymbols: state.comparisonSymbols ?? [],
    indicatorPaneHeightRatios: state.indicatorPaneHeightRatios,
  })
  try {
    return JSON.stringify(payload)
  } catch (cause) {
    throw new LayoutStateError(
      `Could not serialize layout: ${cause instanceof Error ? cause.message : String(cause)}`,
    )
  }
}

/** Decode and validate an opaque layout record before changing the chart. */
export function parseLayoutState(content: string): LayoutState {
  let value: unknown
  try {
    value = JSON.parse(content)
  } catch (cause) {
    throw new LayoutStateError(
      `Saved layout is not valid JSON: ${cause instanceof Error ? cause.message : String(cause)}`,
    )
  }
  return parsePayload(value)
}
