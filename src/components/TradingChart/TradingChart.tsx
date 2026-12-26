import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useContext,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from 'react'
import { CHART_LAYOUT } from './defaults.js'
import { formatValue, pricePrecisionFromTickSize } from './format.js'
import type { Datafeed } from './datafeed.js'
import type { SymbolSearchResult } from './datafeed.js'
import { BUILTIN_INDICATORS } from './indicators/builtins.js'
import { calculateIndicators } from './indicators/calculate.js'
import {
  mergeIndicatorDefinitions,
  normalizeIndicatorConfig,
} from './indicators/registry.js'
import type {
  IndicatorConfig,
  IndicatorDefinition,
} from './indicators/types.js'
import {
  resolveIndicatorTemplateStorage,
  type IndicatorTemplateRecord,
  type IndicatorTemplateStorage,
} from './indicatorTemplates.js'
import type {
  DrawingAnchor,
  DrawingStyle,
  DrawingObject,
  DrawingState,
  DrawingType,
  LineStyleDrawingType,
} from './drawings/types.js'
import {
  isIconMarkerType,
  isLineStyleDrawingType,
  isPositionDrawingType,
} from './drawings/types.js'
import { createDefaultFibonacciLevels } from './drawings/fibonacci.js'
import {
  createDrawingHistory,
  redoDrawingHistory,
  recordDrawingHistory,
  undoDrawingHistory,
} from './drawings/history.js'
import { pointerToDrawingAnchor } from './drawings/coordinates.js'
import { doubleTopBottomKind } from './drawings/doubleTopBottom.js'
import { isElliottCorrectionWaveTimeOrderValid } from './drawings/elliottCorrectionWave.js'
import { isElliottImpulseWaveTimeOrderValid } from './drawings/elliottImpulseWave.js'
import { hitTestDrawing } from './drawings/hitTest.js'
import { calculatePositionMetrics } from './drawings/positionMetrics.js'
import { isBrushStrokeValid, shouldAppendBrushPoint } from './drawings/brush.js'
import { snapAnchoredVwapAnchor } from './drawings/anchoredVwap.js'
import type { DrawingPreview } from './drawings/renderer.js'
import type { MeasurementState } from './measurement.js'
import { zoomSelectionResult } from './zoomSelection.js'
import { parseSession, type SessionMode } from './sessions.js'
import { isValidTimeZone, resolveTimeZone } from './timeZones.js'
import {
  DEFAULT_VISIBLE_BARS,
  useComparisonDatafeeds,
  useDatafeed,
  type PreparedFeedSymbol,
} from './useDatafeed.js'
import {
  comparisonSeriesThroughTime,
  type ComparisonSeries,
} from './comparison.js'
import { useMarks, type MarkWindow } from './useMarks.js'
import {
  createLayoutId,
  resolveLayoutStorage,
  type ChartLayoutRecord,
  type LayoutStorage,
} from './layouts.js'
import {
  parseLayoutState,
  serializeLayoutState,
  type LayoutState,
  type LayoutStateInput,
} from './layoutState.js'
import {
  copySnapshotBlob,
  createSnapshotBlob,
  createSnapshotFilename,
  downloadSnapshotBlob,
  supportsCanvasSnapshot,
  supportsClipboardImage,
} from './snapshot.js'
import {
  createChartDataFilename,
  downloadChartDataCsv,
} from './chartDataExport.js'
import {
  createQuickSearchCommands,
  type QuickSearchCommand,
} from './quickSearchCommands.js'
import {
  DOUBLE_TAP_DISTANCE_TOLERANCE,
  LONG_PRESS_DELAY_MS,
  LONG_PRESS_MOVE_TOLERANCE,
  getPinchUpdate,
  isDoubleTap,
  isLongPress,
  measurePinch,
  type PinchMetrics,
  type TouchSample,
  type TouchPoint,
} from './touchGestures.js'
import {
  DEFAULT_INTERVAL,
  RANGE_TABS,
  intervalDurationMs,
  type Interval,
  type RangeTabId,
} from './intervals.js'
import {
  clampViewport,
  findOrderViolation,
  fitLastBars,
  panViewport,
  viewportForTimeRange,
  viewportAfterUpdate,
  visibleTimeRange as getVisibleTimeRange,
  zoomViewport,
  type Bar,
  type TimeRange,
  type ViewportState,
} from './model.js'
import {
  computeGeometry as computeGeometryBase,
  createViewportBounds,
  formatPrimaryPriceLabel,
  getPriceScaleInfo,
  prepareScene,
  renderMain,
  renderOverlay,
} from './renderer.js'
import {
  indexAtX,
  barCentreX,
  visibleIndexRange,
  DEFAULT_PRICE_SCALE,
  dragPriceRange,
  isPriceRangeCompatible,
  type PriceRange,
  type PriceScaleState,
} from './scale.js'
import {
  CHART_STYLES,
  heikinAshi,
  kagiBars,
  kagiPath,
  lineBreak,
  rangeBars,
  pointAndFigureSeries,
  renko,
  type ChartStyle,
  type KagiPathPoint,
  type PointAndFigureSeries,
} from './seriesStyles.js'
import { ensureStyles } from './styles.js'
import { TradingChartGridPanelContext } from './TradingChartGridPanelContext.js'
import { syncedCrosshairXAtTime } from './gridCrosshairSync.js'
import {
  layoutIndicatorPanes,
  PANE_GAP,
  PANE_MAX_HEIGHT,
  PANE_MIN_HEIGHT,
  resizeIndicatorPaneHeights,
} from './indicators/layout.js'
import { createSyntheticBars } from './synthetic.js'
import {
  resolveTheme,
  themeVariables,
  type ChartThemeId,
  type ChartThemeOverrides,
} from './theme.js'
import {
  DEFAULT_BOTTOM_TOOLBAR_OPTIONS,
  DEFAULT_DRAWING_TOOLBAR_OPTIONS,
  DEFAULT_TOP_TOOLBAR_OPTIONS,
  DRAWING_TOOL_IDS,
  type ChartBottomToolbarOptions,
  type ChartDrawingToolbarOptions,
  type ChartTopToolbarOptions,
} from './toolbarOptions.js'
import { useFullscreen } from './useFullscreen.js'
import {
  DEFAULT_REPLAY_SPEED,
  replayDelayMs,
  type ReplaySpeed,
} from './replaySpeed.js'
import { BottomToolbar } from './ui/BottomToolbar.js'
import { LeftToolbar } from './ui/LeftToolbar.js'
import { PriceScaleMenu } from './ui/PriceScaleMenu.js'
import { TimeScaleMenu } from './ui/TimeScaleMenu.js'
import { TouchNavigationControls } from './ui/TouchNavigationControls.js'
import { Legend, type LegendHandle } from './ui/Legend.js'
import {
  ComparisonLegend,
  type ComparisonLegendHandle,
  type ComparisonLegendItem,
} from './ui/ComparisonLegend.js'
import { TopToolbar, type ChartDialogId } from './ui/TopToolbar.js'
import { SettingsDialog, type SettingsTab } from './ui/SettingsDialog.js'
import { QuickSearchDialog } from './ui/QuickSearchDialog.js'
import { ObjectTreeDialog } from './ui/ObjectTreeDialog.js'
import { TextAnnotationDialog } from './ui/TextAnnotationDialog.js'
import { arrowLineGeometryFor } from './drawings/arrowLine.js'
import { drawingAnchorToPoint } from './drawings/coordinates.js'
import { GoToDialog } from './ui/GoToDialog.js'
import { TimezoneDialog } from './ui/TimezoneDialog.js'
import { MarkOverlay, type MarkOverlayHandle } from './ui/MarkOverlay.js'
import { SaveLayoutDialog } from './ui/SaveLayoutDialog.js'
import { ChartLayoutsDialog } from './ui/ChartLayoutsDialog.js'
import { ChartContextMenu } from './ui/ChartContextMenu.js'
import { PriceAlertsDialog } from './ui/PriceAlertsDialog.js'
import {
  advancePriceAlerts,
  createPriceAlert,
  type PriceAlert,
  type PriceAlertDirection,
} from './priceAlerts.js'
import {
  IndicatorLegend,
  IndicatorSettingsDialog,
  type IndicatorLegendHandle,
} from './ui/IndicatorLegend.js'

type MultiAnchorDrawingType = Extract<
  DrawingType,
  | 'parallelChannel'
  | 'pitchfork'
  | 'fibonacciExtension'
  | 'fibonacciChannel'
  | 'curve'
  | 'doubleCurve'
  | 'fibonacciCircles'
  | 'fibonacciSpiral'
  | 'fibonacciWedge'
  | 'fixedRangeVolumeProfile'
  | 'trianglePattern'
  | 'headAndShouldersPattern'
  | 'doubleTopBottomPattern'
  | 'elliottImpulseWave'
  | 'elliottCorrectionWave'
>

function isMultiAnchorDrawingType(
  type: string,
): type is MultiAnchorDrawingType {
  return (
    type === 'parallelChannel' ||
    type === 'pitchfork' ||
    type === 'fibonacciExtension' ||
    type === 'fibonacciChannel' ||
    type === 'curve' ||
    type === 'doubleCurve' ||
    type === 'fibonacciCircles' ||
    type === 'fibonacciSpiral' ||
    type === 'fibonacciWedge' ||
    type === 'fixedRangeVolumeProfile' ||
    type === 'trianglePattern' ||
    type === 'headAndShouldersPattern' ||
    type === 'doubleTopBottomPattern' ||
    type === 'elliottImpulseWave' ||
    type === 'elliottCorrectionWave'
  )
}

function multiAnchorCount(type: MultiAnchorDrawingType): number {
  if (type === 'doubleCurve') return 4
  if (
    type === 'fixedRangeVolumeProfile' ||
    type === 'fibonacciCircles' ||
    type === 'fibonacciSpiral' ||
    type === 'fibonacciWedge'
  )
    return 2
  if (type === 'headAndShouldersPattern') return 5
  if (type === 'elliottImpulseWave') return 6
  if (type === 'elliottCorrectionWave') return 4
  return 3
}

function rangeViewport(
  id: RangeTabId,
  bars: readonly Bar[],
  plotWidth: number,
) {
  const tab = RANGE_TABS.find((item) => item.id === id)
  const end = bars.at(-1)?.time
  if (!tab || end === undefined) return null
  const from = tab.start(end)
  const margin = (end - from) * CHART_LAYOUT.rightMarginRatio
  return viewportForTimeRange(
    bars,
    from,
    end + margin,
    createViewportBounds(plotWidth),
  )
}

function nextIndicatorInstanceId(
  definitionId: string,
  usedIds: ReadonlySet<string>,
  sequence: { current: number },
): string {
  let id: string
  do {
    id = `${definitionId}-${++sequence.current}`
  } while (usedIds.has(id))
  return id
}

function sourceIndexAtOrBefore(bars: readonly Bar[], time: number): number {
  let low = 0
  let high = bars.length
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (bars[middle]!.time <= time) low = middle + 1
    else high = middle
  }
  return Math.max(0, low - 1)
}

export interface TradingChartProps {
  /**
   * Bars to render, strictly ascending in time. When omitted the chart shows
   * a built-in synthetic demo series for the current interval instead of
   * requesting anything.
   */
  data?: readonly Bar[]
  /** Optional live minute source. Explicit data, including [], takes priority. */
  datafeed?: Datafeed
  /** Extra class names merged onto the root element, after the base class. */
  className?: string
  /** Colour scheme of the chart and its shell; `light` when omitted. */
  theme?: ChartThemeId
  /** Override individual theme tokens, including plot, grid and up/down colors. */
  themeOverrides?: ChartThemeOverrides
  /** Per-control top toolbar visibility; omitted controls stay visible. */
  topToolbar?: ChartTopToolbarOptions
  /** Per-control bottom toolbar visibility; omitted controls stay visible. */
  bottomToolbar?: ChartBottomToolbarOptions
  /** Per-tool and object-control visibility for the drawing toolbar. */
  drawingToolbar?: ChartDrawingToolbarOptions
  /** Initial style for an uncontrolled chart. Defaults to candles. */
  defaultChartStyle?: ChartStyle
  /** Controls the price series style. */
  chartStyle?: ChartStyle
  /** Kagi reversal percentage, from 0.1 to 50; defaults to 1. */
  kagiReversalPercent?: number
  /** Point & Figure box size as a percentage of the first valid close. */
  pointAndFigureBoxSizePercent?: number
  /** Point & Figure reversal column size in boxes; defaults to 3. */
  pointAndFigureReversalBoxes?: number
  /** Range bar size as a percentage of the first valid close; defaults to 1. */
  rangeBarSizePercent?: number
  /** Reports a style selection in either mode. */
  onChartStyleChange?: (style: ChartStyle) => void
  /** Ticker of the instrument, shown in the toolbar; `DEMO` when omitted. */
  symbol?: string
  /** Reports symbol requests; together with `symbol` makes selection controlled. */
  onSymbolChange?: (symbol: string) => void
  /** Name shown in the legend; `Demo` when omitted. */
  symbolDescription?: string
  /** Exchange or data source named in the legend; `Synthetic` when omitted. */
  exchange?: string
  /** Interval the chart starts with when `interval` is not passed. */
  defaultInterval?: Interval
  /** Number of latest bars shown by default, from 1 to 6000; defaults to 650. */
  defaultVisibleBars?: number
  /**
   * The current interval, making the chart controlled. Together with
   * `onIntervalChange` this also enables the interval controls while custom
   * `data` is shown; the data has to match the interval then.
   */
  interval?: Interval
  /** Called with the interval the user picked, when the chart is controlled. */
  onIntervalChange?: (interval: Interval) => void
  /** Controls the visible UTC time window when supplied. */
  visibleTimeRange?: TimeRange
  /** Reports local pan/zoom requests, or requests for a controlled range. */
  onVisibleTimeRangeChange?: (range: TimeRange) => void
  /** Reports the bar and raw price under the local or synchronized crosshair. */
  onCrosshairMove?: (event: CrosshairMoveEvent | null) => void
  /** Stroke color for local and synchronized crosshair guides; omitted uses the theme. */
  crosshairColor?: string
  /** Crosshair guide stroke pattern; dashed when omitted. */
  crosshairLineStyle?: 'solid' | 'dashed' | 'dotted'
  /** Reports a completed Cursor-mode click on a loaded bar. */
  onBarClick?: (event: BarClickEvent) => void
  /** Reports each local price-alert crossing once. */
  onPriceAlert?: (event: PriceAlertEvent) => void
  /** Optional generic text watermark centred inside the price plot. */
  watermark?: string
  /** Overrides displayed price decimals from 0 to 10; omitted uses automatic precision. */
  pricePrecision?: number
  /** Custom synchronous indicator definitions; built-ins are included by default. */
  indicatorDefinitions?: readonly IndicatorDefinition[]
  /** Controlled active indicator instances. */
  indicators?: readonly IndicatorConfig[]
  /** Initial indicator instances in uncontrolled mode. */
  defaultIndicators?: readonly IndicatorConfig[]
  /** Reports proposed indicator additions, changes and removals. */
  onIndicatorsChange?: (indicators: readonly IndicatorConfig[]) => void
  /** Storage for reusable indicator templates; omitted uses browser localStorage. */
  indicatorTemplateStorage?: IndicatorTemplateStorage | null
  /** Uses a custom layout store; `null` disables browser layout persistence. */
  layoutStorage?: LayoutStorage | null
}

/** Crosshair data at one primary bar; `price` is null for vertical-only guides. */
export interface CrosshairMoveEvent {
  time: number
  bar: Bar
  price: number | null
}

function resolveDefaultVisibleBars(value: number | undefined): number {
  return Number.isInteger(value) &&
    value !== undefined &&
    value >= 1 &&
    value <= 6_000
    ? value
    : DEFAULT_VISIBLE_BARS
}

export type BarClickEvent = CrosshairMoveEvent

export interface PriceAlertEvent {
  alertId: string
  symbol: string
  price: number
  direction: 'up' | 'down' | 'either'
  time: number
  bar: Bar
}

interface EngineState {
  axisDrag: {
    startY: number
    range: NonNullable<PriceScaleState['manualRange']>
  } | null
  size: { width: number; height: number } | null
  viewport: ViewportState | null
  crosshair: { x: number; y: number } | null
  /** Client x of the previous pointer move while dragging, null when not dragging. */
  dragClientX: number | null
}

interface IndicatorPaneResizeState {
  separatorIndex: number
  startY: number
  heights: readonly number[]
  baseRatios: readonly number[]
  totalPlotHeight: number
}

interface DrawingDrag {
  objectId: string
  anchorIndex: number | null
  pointer: DrawingAnchor
  anchors: readonly DrawingAnchor[]
  verticalOnly: boolean
  historyRecorded: boolean
}

interface RectangleGesture {
  startX: number
  startY: number
  moved: boolean
}

interface BrushDrawingSession {
  tool: 'brush' | 'highlighter'
  pointerId: number
  anchors: DrawingAnchor[]
  points: { x: number; y: number }[]
}

interface BrushDrawingSession {
  anchors: DrawingAnchor[]
  points: { x: number; y: number }[]
}

type TouchZone = 'plot' | 'priceAxis' | 'timeAxis'

interface TouchPressGesture {
  pointerId: number
  zone: TouchZone
  start: TouchSample
  current: TouchPoint
  clientX: number
  clientY: number
  timer: number
  triggered: boolean
}

interface TouchTrackingTap {
  pointerId: number
  origin: TouchPoint
  moved: boolean
}

interface TouchDrawingTap {
  objectId: string
  sample: TouchSample
}

interface PendingTouchDrawingTap {
  pointerId: number
  objectId: string
  origin: TouchPoint
  moved: boolean
  verticalOnly: boolean
}

const ZOOM_FACTOR = 1.1
const EMPTY_DRAWING_STATE: DrawingState = {
  objects: [],
  selectedId: null,
  tool: 'cursor',
  stayInDrawingMode: false,
  magnetMode: 'off',
  lockAll: false,
  hideAll: false,
}

/**
 * Canvas-rendered candlestick chart inside a charting shell: toolbars, a
 * legend, a bottom bar with time ranges, and a light and a dark theme.
 * Rendering and interaction are imperative inside the engine; React owns
 * the lifecycle, the props and the shell.
 */
export function TradingChart({
  data,
  datafeed,
  className,
  theme = 'light',
  themeOverrides,
  topToolbar,
  bottomToolbar,
  drawingToolbar,
  defaultChartStyle = 'candles',
  chartStyle,
  kagiReversalPercent,
  pointAndFigureBoxSizePercent,
  pointAndFigureReversalBoxes,
  rangeBarSizePercent,
  onChartStyleChange,
  symbol: symbolProp,
  onSymbolChange,
  symbolDescription,
  exchange,
  defaultInterval = DEFAULT_INTERVAL,
  defaultVisibleBars,
  interval,
  onIntervalChange,
  visibleTimeRange,
  onVisibleTimeRangeChange,
  onCrosshairMove,
  crosshairColor,
  crosshairLineStyle,
  onBarClick,
  onPriceAlert,
  watermark,
  pricePrecision,
  indicatorDefinitions,
  indicators,
  defaultIndicators,
  onIndicatorsChange,
  indicatorTemplateStorage,
  layoutStorage,
}: TradingChartProps = {}): ReactElement {
  // The stylesheet has to be in place before the shell is painted.
  useInsertionEffect(ensureStyles, [])
  const gridPanelContext = useContext(TradingChartGridPanelContext)
  const symbol = symbolProp ?? 'DEMO'
  const symbolIsControlled =
    symbolProp !== undefined && onSymbolChange !== undefined
  const visibleTimeRangeIsControlled = visibleTimeRange !== undefined
  const [effectiveDefaultVisibleBars] = useState(() =>
    resolveDefaultVisibleBars(defaultVisibleBars),
  )
  const [indicatorPaneHeightRatios, setIndicatorPaneHeightRatios] = useState<
    readonly number[] | undefined
  >(undefined)
  const [activePaneSeparator, setActivePaneSeparator] = useState<number | null>(
    null,
  )
  const [plotSize, setPlotSize] = useState<{
    width: number
    height: number
  } | null>(null)
  const [showGoToLatest, setShowGoToLatest] = useState(false)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const plotRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const mainRef = useRef<HTMLCanvasElement | null>(null)
  const overlayRef = useRef<HTMLCanvasElement | null>(null)
  const settingsTriggerRef = useRef<HTMLButtonElement | null>(null)
  const layoutSaveTriggerRef = useRef<HTMLButtonElement | null>(null)
  const chartLayoutsTriggerRef = useRef<HTMLButtonElement | null>(null)
  const quickSearchTriggerRef = useRef<HTMLButtonElement | null>(null)
  const quickSearchReturnRef = useRef<HTMLElement | null>(null)
  const objectTreeTriggerRef = useRef<HTMLButtonElement | null>(null)
  const goToTriggerRef = useRef<HTMLButtonElement | null>(null)
  const timezoneTriggerRef = useRef<HTMLButtonElement | null>(null)
  const legendRef = useRef<LegendHandle | null>(null)
  const comparisonLegendRef = useRef<ComparisonLegendHandle | null>(null)
  const indicatorLegendRef = useRef<IndicatorLegendHandle | null>(null)
  const paneResizeRef = useRef<IndicatorPaneResizeState | null>(null)
  const indicatorSettingsTriggerRef = useRef<HTMLElement | null>(null)
  const drawingPreviewRef = useRef<DrawingPreview | null>(null)
  const brushDrawingRef = useRef<BrushDrawingSession | null>(null)
  const polylineDrawingRef = useRef<DrawingAnchor[] | null>(null)
  const pendingPolylineTouchTapRef = useRef<{
    pointerId: number
    origin: TouchPoint
    moved: boolean
  } | null>(null)
  const lastPolylineTouchTapRef = useRef<TouchSample | null>(null)
  const multiAnchorDrawingRef = useRef<{
    type: MultiAnchorDrawingType
    anchors: DrawingAnchor[]
  } | null>(null)
  const measurementRef = useRef<MeasurementState | null>(null)
  const drawingSceneRef = useRef<ReturnType<typeof prepareScene>>(null)
  const comparisonSeriesRef = useRef<readonly ComparisonSeries[]>([])
  const markOverlayRef = useRef<MarkOverlayHandle | null>(null)
  const displayTimeZoneRef = useRef('UTC')
  const drawingSequenceRef = useRef(0)
  const drawingDragRef = useRef<DrawingDrag | null>(null)
  const rectangleGestureRef = useRef<RectangleGesture | null>(null)
  const touchPointersRef = useRef(new Map<number, TouchPoint>())
  const pinchMetricsRef = useRef<PinchMetrics | null>(null)
  const pinchPointerIdsRef = useRef<[number, number] | null>(null)
  const touchSequenceConsumedRef = useRef(false)
  const touchPressRef = useRef<TouchPressGesture | null>(null)
  const touchTrackingTapRef = useRef<TouchTrackingTap | null>(null)
  const touchTrackingRef = useRef(false)
  const lastTouchDrawingTapRef = useRef<TouchDrawingTap | null>(null)
  const pendingTouchDrawingTapRef = useRef<PendingTouchDrawingTap | null>(null)
  const stateRef = useRef<EngineState>({
    axisDrag: null,
    size: null,
    viewport: null,
    crosshair: null,
    dragClientX: null,
  })
  const controlledVisibleViewportRef = useRef<ViewportState | null>(null)
  const lastVisibleTimeRangeRef = useRef<TimeRange | null>(null)
  const lastCrosshairMoveRef = useRef<CrosshairMoveEvent | null | undefined>(
    undefined,
  )
  const barClickCandidateRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    moved: boolean
    eligible: boolean
  } | null>(null)
  const syncedCrosshairTimeRef = useRef<number | null>(null)
  const intervalFromGridRef = useRef<(interval: Interval) => void>(() => {})
  const timeRangeFromGridRef = useRef<(range: TimeRange) => void>(() => {})
  const scheduleRef = useRef<() => void>(() => {})
  const frameRef = useRef<number | null>(null)
  // The series the engine has already applied a view for.
  const appliedRef = useRef<{
    source: object
    bars: readonly Bar[]
    interval: Interval
  } | null>(null)
  // Range tab waiting to be applied by the series effect.
  const pendingRangeRef = useRef<RangeTabId | null>(null)

  const [themeOverride, setThemeOverride] = useState<{
    prop: ChartThemeId
    value: ChartThemeId
  } | null>(null)
  const currentTheme =
    themeOverride?.prop === theme ? themeOverride.value : theme
  const chartTheme = useMemo(
    () => ({ ...resolveTheme(currentTheme), ...themeOverrides }),
    [currentTheme, themeOverrides],
  )
  const variables = useMemo(() => themeVariables(chartTheme), [chartTheme])
  const topToolbarOptions = { ...DEFAULT_TOP_TOOLBAR_OPTIONS, ...topToolbar }
  const bottomToolbarOptions = {
    ...DEFAULT_BOTTOM_TOOLBAR_OPTIONS,
    ...bottomToolbar,
  }
  const drawingToolbarOptions = {
    ...DEFAULT_DRAWING_TOOLBAR_OPTIONS,
    ...drawingToolbar,
  }
  const drawingTools = drawingToolbar?.tools
  const topToolbarVisible = Object.values(topToolbarOptions).some(Boolean)
  const bottomToolbarVisible = Object.entries(bottomToolbarOptions).some(
    ([key, enabled]) => enabled && (key !== 'goToLatest' || showGoToLatest),
  )
  const drawingToolbarVisible =
    Object.keys(DEFAULT_DRAWING_TOOLBAR_OPTIONS).some(
      (key) =>
        key !== 'toggleVisibility' &&
        drawingToolbarOptions[
          key as keyof typeof DEFAULT_DRAWING_TOOLBAR_OPTIONS
        ],
    ) || DRAWING_TOOL_IDS.some((tool) => drawingTools?.[tool] !== false)

  const [internalInterval, setInternalInterval] = useState(defaultInterval)
  const [replayIndex, setReplayIndex] = useState<number | null>(null)
  const [replaySelecting, setReplaySelecting] = useState(false)
  const [replayPlaying, setReplayPlaying] = useState(false)
  const [replaySpeed, setReplaySpeed] =
    useState<ReplaySpeed>(DEFAULT_REPLAY_SPEED)
  const [replaySessionKey, setReplaySessionKey] = useState<object | null>(null)
  const replayViewportRef = useRef<ViewportState | null>(null)
  const [symbolState, setSymbolState] = useState({
    prop: symbol,
    value: symbol,
  })
  const currentSymbol = symbolIsControlled
    ? symbol
    : symbolState.prop === symbol
      ? symbolState.value
      : symbol
  const feed = data === undefined ? datafeed : undefined
  const query = feed ? currentSymbol : ''
  const source = useMemo(
    () => ({ feed, query, data, symbol: currentSymbol }),
    [feed, query, data, currentSymbol],
  )
  const selectSymbol = useCallback(
    (result: SymbolSearchResult) => {
      if (!symbolIsControlled)
        setSymbolState({ prop: symbol, value: result.symbol })
      onSymbolChange?.(result.symbol)
      if (gridPanelContext?.syncSymbol)
        gridPanelContext.publishSymbol(result.symbol)
    },
    [gridPanelContext, onSymbolChange, symbol, symbolIsControlled],
  )
  const [activeRange, setActiveRange] = useState<{
    id: RangeTabId
    source: object
  } | null>(null)
  const selectedRange =
    data === undefined &&
    interval === undefined &&
    activeRange?.source === source
      ? activeRange.id
      : null
  const [leftHidden, setLeftHidden] = useState(false)
  const [activeDialog, setActiveDialog] = useState<ChartDialogId>(null)
  const [priceAlerts, setPriceAlerts] = useState<readonly PriceAlert[]>([])
  const priceAlertsRef = useRef<readonly PriceAlert[]>([])
  const [pendingPriceAlert, setPendingPriceAlert] = useState<number | null>(
    null,
  )
  const [priceAlertAnnouncement, setPriceAlertAnnouncement] = useState('')
  const priceAlertIdRef = useRef(0)
  const priceAlertSourceRef = useRef<typeof source | null>(null)
  const replayAlertSuspendedRef = useRef(false)
  const [pendingTextAnchor, setPendingTextAnchor] =
    useState<DrawingAnchor | null>(null)
  const [pendingCalloutAnchors, setPendingCalloutAnchors] = useState<
    readonly [DrawingAnchor, DrawingAnchor] | null
  >(null)
  const [pendingPriceNoteAnchors, setPendingPriceNoteAnchors] = useState<
    readonly [DrawingAnchor, DrawingAnchor] | null
  >(null)
  const [comparisonSymbols, setComparisonSymbols] = useState<readonly string[]>(
    [],
  )
  const [comparisonGeneration, setComparisonGeneration] = useState(0)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('Symbol')
  const [layoutStorageResolution, setLayoutStorageResolution] = useState<{
    configured: LayoutStorage | null | undefined
    storage: LayoutStorage | null
  } | null>(null)
  const [
    indicatorTemplateStorageResolution,
    setIndicatorTemplateStorageResolution,
  ] = useState<{
    configured: IndicatorTemplateStorage | null | undefined
    storage: IndicatorTemplateStorage | null
  } | null>(null)
  const effectiveLayoutStorage =
    layoutStorageResolution &&
    layoutStorageResolution.configured === layoutStorage
      ? layoutStorageResolution.storage
      : null
  const effectiveIndicatorTemplateStorage =
    indicatorTemplateStorageResolution &&
    indicatorTemplateStorageResolution.configured === indicatorTemplateStorage
      ? indicatorTemplateStorageResolution.storage
      : null
  const [activeLayout, setActiveLayout] = useState<{
    id: string
    name: string
  } | null>(null)
  const [preparedFeedSymbol, setPreparedFeedSymbol] =
    useState<PreparedFeedSymbol | null>(null)
  const [pendingLayoutRestore, setPendingLayoutRestore] = useState<{
    generation: number
    state: LayoutState
  } | null>(null)
  const layoutLoadGenerationRef = useRef(0)
  const [timezoneSelection, setTimezoneSelection] = useState<string | null>(
    null,
  )
  const [sessionMode, setSessionMode] = useState<SessionMode>('regular')
  const [showOHLC, setShowOHLC] = useState(true)
  const [showChange, setShowChange] = useState(true)
  const [showVolume, setShowVolume] = useState(true)
  const [showVolumeOverlay, setShowVolumeOverlay] = useState(true)
  const [showHorizontalGrid, setShowHorizontalGrid] = useState(true)
  const [showVerticalGrid, setShowVerticalGrid] = useState(true)
  const [showLastPriceLine, setShowLastPriceLine] = useState(true)
  const [touchTracking, setTouchTracking] = useState(false)
  const [snapshotCapabilities, setSnapshotCapabilities] = useState({
    canvas: false,
    clipboard: false,
  })
  const [snapshotFeedback, setSnapshotFeedback] = useState<{
    kind: 'success' | 'error'
    message: string
  } | null>(null)
  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (!active) return
      setSnapshotCapabilities({
        canvas: supportsCanvasSnapshot(),
        clipboard: supportsClipboardImage(),
      })
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [])
  useEffect(() => {
    if (!snapshotFeedback) return
    const timer = window.setTimeout(() => setSnapshotFeedback(null), 4000)
    return () => window.clearTimeout(timer)
  }, [snapshotFeedback])
  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (!active) return
      layoutLoadGenerationRef.current += 1
      setActiveLayout(null)
      setPendingLayoutRestore(null)
      setLayoutStorageResolution({
        configured: layoutStorage,
        storage: resolveLayoutStorage(layoutStorage),
      })
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [layoutStorage])
  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (!active) return
      setIndicatorTemplateStorageResolution({
        configured: indicatorTemplateStorage,
        storage: resolveIndicatorTemplateStorage(indicatorTemplateStorage),
      })
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [indicatorTemplateStorage])
  const [drawingStore, setDrawingStore] = useState({
    source,
    state: EMPTY_DRAWING_STATE,
  })
  const [lineStyleDefaults, setLineStyleDefaults] = useState<
    Partial<Record<LineStyleDrawingType, DrawingStyle>>
  >({})
  const drawingState =
    drawingStore.source === source ? drawingStore.state : EMPTY_DRAWING_STATE
  const drawingStateRef = useRef<DrawingState>(EMPTY_DRAWING_STATE)
  const [drawingHistoryState, setDrawingHistoryState] = useState({
    source,
    history: createDrawingHistory(),
  })
  const drawingHistoryRef = useRef(drawingHistoryState)
  const updateDrawingState = useCallback(
    (
      update: (previous: DrawingState) => DrawingState,
      recordHistory = true,
    ) => {
      const previous = drawingStateRef.current
      const next = update(previous)
      if (previous.tool === 'polyline' && next.tool !== 'polyline') {
        polylineDrawingRef.current = null
        pendingPolylineTouchTapRef.current = null
        lastPolylineTouchTapRef.current = null
      }
      let historyState = drawingHistoryRef.current
      if (historyState.source !== source)
        historyState = { source, history: createDrawingHistory() }
      if (recordHistory && next.objects !== previous.objects) {
        historyState = {
          source,
          history: recordDrawingHistory(historyState.history, {
            objects: previous.objects,
            selectedId: previous.selectedId,
          }),
        }
      }
      if (historyState !== drawingHistoryRef.current) {
        drawingHistoryRef.current = historyState
        setDrawingHistoryState(historyState)
      }
      drawingStateRef.current = next
      setDrawingStore({ source, state: next })
    },
    [source],
  )
  const canUndo =
    drawingHistoryState.source === source &&
    drawingHistoryState.history.past.length > 0
  const canRedo =
    drawingHistoryState.source === source &&
    drawingHistoryState.history.future.length > 0
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<string | null>(
    null,
  )
  const indicatorSequenceRef = useRef(0)
  const pendingGoToRef = useRef<number | null>(null)
  const goToLoadingStartedRef = useRef(false)
  const [goToLoading, setGoToLoading] = useState(false)
  const [goToMessage, setGoToMessage] = useState<string | null>(null)
  // Bumped by every range tab press, so the series effect runs even when the
  // tab leaves the interval unchanged.
  const [rangeRequest, setRangeRequest] = useState(0)
  const fullscreen = useFullscreen(rootRef)
  const currentInterval = interval ?? internalInterval
  const replayKey = useMemo(
    () => ({ source, interval: currentInterval }),
    [source, currentInterval],
  )
  const replayContextActive = replaySessionKey === replayKey
  const activeReplayIndex = replayContextActive ? replayIndex : null
  const activeReplaySelecting = replayContextActive && replaySelecting
  const activeReplayPlaying = replayContextActive && replayPlaying
  const openQuickSearch = useCallback(
    (returnFocus: HTMLElement | null) => {
      quickSearchReturnRef.current =
        returnFocus ?? quickSearchTriggerRef.current
      setActiveDialog('quickSearch')
    },
    [setActiveDialog],
  )
  const performSnapshot = useCallback(
    async (action: 'download' | 'copy') => {
      setSnapshotFeedback(null)
      try {
        const blob = await createSnapshotBlob(
          mainRef.current,
          overlayRef.current,
        )
        if (action === 'download') {
          downloadSnapshotBlob(
            blob,
            createSnapshotFilename(currentSymbol, currentInterval),
          )
          setSnapshotFeedback({
            kind: 'success',
            message: 'Snapshot downloaded.',
          })
        } else {
          await copySnapshotBlob(blob)
          setSnapshotFeedback({
            kind: 'success',
            message: 'Image copied to clipboard.',
          })
        }
      } catch (error) {
        setSnapshotFeedback({
          kind: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Could not export the chart image.',
        })
      }
    },
    [currentInterval, currentSymbol],
  )
  const onSnapshotDownload = useCallback(
    () => void performSnapshot('download'),
    [performSnapshot],
  )
  const onSnapshotCopy = useCallback(
    () => void performSnapshot('copy'),
    [performSnapshot],
  )
  const [historyTarget, setHistoryTarget] = useState<{
    source: object
    interval: Interval
    from: number
  } | null>(null)
  const [markRange, setMarkRange] = useState<MarkWindow | null>(null)
  const markRangeRef = useRef<MarkWindow | null>(null)
  const historyFrom =
    historyTarget?.source === source &&
    historyTarget.interval === currentInterval
      ? historyTarget.from
      : null
  const feedData = useDatafeed(
    feed,
    currentSymbol,
    currentInterval,
    historyFrom,
    sessionMode,
    preparedFeedSymbol,
    effectiveDefaultVisibleBars,
  )
  const symbolPricePrecision = feedData.info
    ? (pricePrecisionFromTickSize(
        feedData.info.minMove,
        feedData.info.priceScale,
      ) ?? undefined)
    : undefined
  const validExplicitPricePrecision =
    Number.isInteger(pricePrecision) &&
    pricePrecision !== undefined &&
    pricePrecision >= 0 &&
    pricePrecision <= 10
  const effectivePricePrecision = validExplicitPricePrecision
    ? pricePrecision
    : symbolPricePrecision
  const comparisonData = useComparisonDatafeeds(
    feed,
    comparisonSymbols,
    currentInterval,
    historyFrom,
    sessionMode,
    `${currentSymbol}:${comparisonGeneration}`,
  )
  const comparisonPalette = useMemo(
    () => [
      chartTheme.lineColor,
      chartTheme.crosshairColor,
      chartTheme.upColor,
      chartTheme.downColor,
    ],
    [chartTheme],
  )
  const comparisonSeries = useMemo(
    () =>
      comparisonSymbols.map((symbol, index) => {
        const snapshot = comparisonData.get(symbol)
        return {
          symbol,
          title: snapshot?.info?.description ?? symbol,
          color: comparisonPalette[index % comparisonPalette.length]!,
          bars: snapshot?.bars ?? [],
        }
      }),
    [comparisonData, comparisonPalette, comparisonSymbols],
  )
  const comparisonLegendItems = useMemo<readonly ComparisonLegendItem[]>(
    () =>
      comparisonSymbols.map((symbol, index) => {
        const snapshot = comparisonData.get(symbol)
        return {
          symbol,
          title: snapshot?.info?.description ?? symbol,
          color: comparisonPalette[index % comparisonPalette.length]!,
          status: snapshot?.loading
            ? 'loading'
            : snapshot?.info
              ? 'ready'
              : 'unavailable',
          streamStatus: snapshot?.streamStatus ?? null,
          onRetry: snapshot?.retryStream,
          connectionError: snapshot?.connectionError ?? null,
          historyError: snapshot?.historyError ?? null,
          onRetryConnection: snapshot?.retryConnection,
          onRetryHistory: snapshot?.retryHistory,
        }
      }),
    [comparisonData, comparisonPalette, comparisonSymbols],
  )
  const exchangeTimeZone = feedData.info?.timezone ?? null
  const selectedTimeZone = timezoneSelection ?? (feed ? 'Exchange' : 'UTC')
  const displayTimeZone = resolveTimeZone(selectedTimeZone, exchangeTimeZone)
  const timezoneLabel =
    selectedTimeZone === 'Exchange'
      ? (exchangeTimeZone ?? 'Exchange')
      : selectedTimeZone
  const sessionSchedule = useMemo(
    () => parseSession(feedData.info?.session ?? ''),
    [feedData.info?.session],
  )
  const sessionEnabled =
    !!feed &&
    sessionSchedule?.kind === 'segments' &&
    !!exchangeTimeZone &&
    isValidTimeZone(exchangeTimeZone)
  const pendingWindow = useRef<ReturnType<typeof getVisibleTimeRange>>(null)
  const loadMore = feedData.loadMore
  const [internalStyle, setInternalStyle] = useState(defaultChartStyle)
  const currentStyle = chartStyle ?? internalStyle
  const definitions = useMemo(
    () =>
      mergeIndicatorDefinitions(BUILTIN_INDICATORS, indicatorDefinitions ?? []),
    [indicatorDefinitions],
  )
  const [internalIndicators, setInternalIndicators] = useState<
    readonly IndicatorConfig[]
  >(() => normalizeIndicatorConfig(defaultIndicators ?? [], definitions))
  const activeIndicatorConfigs = useMemo(
    () =>
      normalizeIndicatorConfig(indicators ?? internalIndicators, definitions),
    [indicators, internalIndicators, definitions],
  )
  const setIndicatorConfigs = useCallback(
    (next: readonly IndicatorConfig[]) => {
      const normalized = normalizeIndicatorConfig(next, definitions)
      if (indicators === undefined) setInternalIndicators(normalized)
      onIndicatorsChange?.(normalized)
    },
    [definitions, indicators, onIndicatorsChange],
  )
  const addIndicator = useCallback(
    (definitionId: string) => {
      const definition = definitions.find((item) => item.id === definitionId)
      if (!definition) return
      const inputs = Object.fromEntries(
        definition.inputs.map((input) => [input.id, input.default]),
      )
      const usedIds = new Set(
        activeIndicatorConfigs.map((indicator) => indicator.instanceId),
      )
      setIndicatorConfigs([
        ...activeIndicatorConfigs,
        {
          instanceId: nextIndicatorInstanceId(
            definitionId,
            usedIds,
            indicatorSequenceRef,
          ),
          definitionId,
          inputs,
        },
      ])
    },
    [activeIndicatorConfigs, definitions, setIndicatorConfigs],
  )
  const applyIndicatorTemplate = useCallback(
    (template: IndicatorTemplateRecord) => {
      const availableDefinitions = new Set(definitions.map(({ id }) => id))
      const usedIds = new Set<string>()
      const configs: IndicatorConfig[] = []
      for (const entry of template.indicators) {
        if (!availableDefinitions.has(entry.definitionId)) continue
        const instanceId = nextIndicatorInstanceId(
          entry.definitionId,
          usedIds,
          indicatorSequenceRef,
        )
        usedIds.add(instanceId)
        configs.push({
          instanceId,
          definitionId: entry.definitionId,
          inputs: { ...entry.inputs },
        })
      }
      if (configs.length) setIndicatorConfigs(configs)
    },
    [definitions, setIndicatorConfigs],
  )
  const removeIndicator = useCallback(
    (instanceId: string) => {
      setIndicatorConfigs(
        activeIndicatorConfigs.filter((item) => item.instanceId !== instanceId),
      )
      if (selectedIndicatorId === instanceId) {
        setActiveDialog(null)
        setSelectedIndicatorId(null)
      }
    },
    [
      activeIndicatorConfigs,
      selectedIndicatorId,
      setActiveDialog,
      setIndicatorConfigs,
      setSelectedIndicatorId,
    ],
  )
  const updateIndicatorInputs = useCallback(
    (instanceId: string, inputs: Record<string, number>) => {
      setIndicatorConfigs(
        activeIndicatorConfigs.map((item) =>
          item.instanceId === instanceId ? { ...item, inputs } : item,
        ),
      )
    },
    [activeIndicatorConfigs, setIndicatorConfigs],
  )
  // A manual range belongs to one data source, interval and style.
  const scaleKey = useMemo(
    () => ({ source, currentInterval, currentStyle }),
    [source, currentInterval, currentStyle],
  )
  const [storedScale, storeScale] = useState({
    key: scaleKey,
    value: DEFAULT_PRICE_SCALE,
  })
  const priceScale = useMemo(
    () =>
      storedScale.key === scaleKey || !storedScale.value.manualRange
        ? storedScale.value
        : { ...storedScale.value, manualRange: null },
    [storedScale, scaleKey],
  )
  const setPriceScale = useCallback(
    (action: React.SetStateAction<PriceScaleState>) => {
      storeScale((previous) => {
        const value =
          previous.key === scaleKey
            ? previous.value
            : { ...previous.value, manualRange: null }
        return {
          key: scaleKey,
          value: typeof action === 'function' ? action(value) : action,
        }
      })
    },
    [scaleKey],
  )
  const addComparisonSymbol = useCallback(
    (result: SymbolSearchResult) => {
      if (
        !feed ||
        result.symbol === currentSymbol ||
        comparisonSymbols.includes(result.symbol)
      )
        return
      if (comparisonSymbols.length === 0)
        setPriceScale((previous) => ({
          ...previous,
          mode: 'percent',
          manualRange: null,
        }))
      setComparisonSymbols([...comparisonSymbols, result.symbol])
    },
    [comparisonSymbols, currentSymbol, feed, setPriceScale],
  )
  const removeComparisonSymbol = useCallback((symbol: string) => {
    setComparisonSymbols((previous) =>
      previous.filter((comparison) => comparison !== symbol),
    )
  }, [])
  const priceRef = useRef(priceScale)
  const rangeRef = useRef<PriceScaleState['manualRange']>(null)
  const [availability, setAvailability] = useState({
    canRelative: true,
    canLog: true,
  })
  const [axisMenu, setAxisMenu] = useState<{ x: number; y: number } | null>(
    null,
  )
  const [chartContextMenu, setChartContextMenu] = useState<{
    x: number
    y: number
    price: number | null
  } | null>(null)
  const [timeAxisMenu, setTimeAxisMenu] = useState<{
    x: number
    y: number
  } | null>(null)
  const [touchNavigationOpen, setTouchNavigationOpen] = useState(false)
  const styleLabel =
    currentStyle === 'candles'
      ? 'candlestick'
      : CHART_STYLES.find((item) => item.id === currentStyle)?.label
  const selectStyle = useCallback(
    (next: ChartStyle) => {
      if (chartStyle === undefined) setInternalStyle(next)
      onChartStyleChange?.(next)
    },
    [chartStyle, onChartStyleChange],
  )

  const bars = useMemo(() => {
    if (feed) return feedData.bars
    if (data === undefined) return createSyntheticBars(currentInterval)
    const violation = findOrderViolation(data)
    if (violation !== -1) {
      console.warn(
        `[TradingChart] data must be strictly ascending in time; first violation at index ${violation}`,
      )
    }
    return data
  }, [data, currentInterval, feed, feedData.bars])
  const replayBars = useMemo(
    () =>
      activeReplayIndex === null
        ? bars
        : bars.slice(
            0,
            Math.max(0, Math.min(activeReplayIndex, bars.length - 1)) + 1,
          ),
    [bars, activeReplayIndex],
  )
  const currentKagiPath = useMemo(
    () =>
      currentStyle === 'kagi'
        ? kagiPath(replayBars, kagiReversalPercent)
        : undefined,
    [currentStyle, kagiReversalPercent, replayBars],
  )
  const currentPointAndFigure = useMemo(
    () =>
      currentStyle === 'pointAndFigure'
        ? pointAndFigureSeries(
            replayBars,
            pointAndFigureBoxSizePercent,
            pointAndFigureReversalBoxes,
          )
        : undefined,
    [
      currentStyle,
      pointAndFigureBoxSizePercent,
      pointAndFigureReversalBoxes,
      replayBars,
    ],
  )
  const currentRangeBars = useMemo(
    () =>
      currentStyle === 'range'
        ? rangeBars(replayBars, rangeBarSizePercent)
        : undefined,
    [currentStyle, rangeBarSizePercent, replayBars],
  )
  useEffect(() => {
    const priorSource = priceAlertSourceRef.current
    const nextSource = source
    if (!priorSource) {
      priceAlertSourceRef.current = nextSource
      return
    }
    if (priorSource !== nextSource) {
      priceAlertSourceRef.current = nextSource
      priceAlertsRef.current = []
      setPriceAlerts([])
      setPriceAlertAnnouncement('')
      replayAlertSuspendedRef.current = false
      scheduleRef.current()
      return
    }
    const latest = bars.at(-1)
    if (!latest || !Number.isFinite(latest.close)) return
    if (activeReplayIndex !== null || activeReplaySelecting) {
      replayAlertSuspendedRef.current = true
      return
    }
    if (replayAlertSuspendedRef.current) {
      replayAlertSuspendedRef.current = false
      const resumed = priceAlertsRef.current.map((alert) =>
        alert.status === 'active'
          ? { ...alert, previousClose: latest.close }
          : alert,
      )
      priceAlertsRef.current = resumed
      setPriceAlerts(resumed)
      return
    }
    const update = advancePriceAlerts(
      priceAlertsRef.current,
      latest.close,
      latest.time,
    )
    const changed = update.alerts.some((alert, index) => {
      const previous = priceAlertsRef.current[index]
      return (
        alert.status !== previous?.status ||
        alert.previousClose !== previous?.previousClose
      )
    })
    if (!changed) return
    priceAlertsRef.current = update.alerts
    setPriceAlerts(update.alerts)
    scheduleRef.current()
    if (update.triggered.length > 0) {
      setPriceAlertAnnouncement(
        update.triggered
          .map(
            (alert) =>
              `${currentSymbol} price alert ${formatValue(alert.price, effectivePricePrecision)} crossed ${alert.direction === 'up' ? 'up' : alert.direction === 'down' ? 'down' : 'in either direction'}`,
          )
          .join('. '),
      )
      for (const alert of update.triggered)
        onPriceAlert?.({
          alertId: alert.id,
          symbol: currentSymbol,
          price: alert.price,
          direction: alert.direction,
          time: latest.time,
          bar: latest,
        })
    }
  }, [
    activeReplayIndex,
    activeReplaySelecting,
    bars,
    currentSymbol,
    effectivePricePrecision,
    onPriceAlert,
    source,
  ])
  const quickSearchCommands = useMemo(
    () =>
      createQuickSearchCommands({
        hasDrawings: drawingState.objects.length > 0,
        layoutStorage: effectiveLayoutStorage !== null,
        fullscreen: fullscreen.supported,
        snapshot: snapshotCapabilities.canvas,
        clipboardImage: snapshotCapabilities.clipboard,
        hasChartData: replayBars.length > 0,
      }),
    [
      drawingState.objects.length,
      effectiveLayoutStorage,
      fullscreen.supported,
      replayBars.length,
      snapshotCapabilities,
    ],
  )
  const performDataExport = useCallback(() => {
    try {
      downloadChartDataCsv(
        replayBars,
        createChartDataFilename(currentSymbol, currentInterval),
      )
      setSnapshotFeedback({
        kind: 'success',
        message: 'Chart data downloaded.',
      })
    } catch (error) {
      setSnapshotFeedback({
        kind: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Could not export chart data.',
      })
    }
  }, [currentInterval, currentSymbol, replayBars])
  const replayTime =
    activeReplayIndex === null ? null : (bars[activeReplayIndex]?.time ?? null)
  const displayComparisonSeries = useMemo(
    () =>
      replayTime === null
        ? comparisonSeries
        : comparisonSeriesThroughTime(comparisonSeries, replayTime),
    [comparisonSeries, replayTime],
  )
  const marks = useMarks(
    feed,
    feedData.info,
    feedData.configuration,
    currentInterval,
    markRange,
  )
  const marksRef = useRef(marks)
  const captureLayoutState = useCallback(
    (): LayoutStateInput => ({
      symbol: currentSymbol,
      interval: currentInterval,
      chartStyle: currentStyle,
      theme: currentTheme,
      priceScale: {
        ...priceScale,
        manualRange: priceScale.manualRange
          ? { ...priceScale.manualRange }
          : null,
      },
      displayTimeZone: selectedTimeZone,
      sessionMode,
      showOHLC,
      showChange,
      showVolume,
      showVolumeOverlay,
      showHorizontalGrid,
      showVerticalGrid,
      showLastPriceLine,
      indicators: activeIndicatorConfigs,
      drawings: drawingState.objects,
      magnetMode: drawingState.magnetMode,
      stayInDrawingMode: drawingState.stayInDrawingMode,
      lockAll: drawingState.lockAll,
      hideAll: drawingState.hideAll,
      drawingStyleDefaults: lineStyleDefaults,
      comparisonSymbols,
      indicatorPaneHeightRatios,
    }),
    [
      activeIndicatorConfigs,
      currentInterval,
      currentStyle,
      currentSymbol,
      currentTheme,
      comparisonSymbols,
      lineStyleDefaults,
      drawingState.objects,
      drawingState.magnetMode,
      drawingState.stayInDrawingMode,
      drawingState.lockAll,
      drawingState.hideAll,
      indicatorPaneHeightRatios,
      priceScale,
      selectedTimeZone,
      sessionMode,
      showChange,
      showOHLC,
      showVolume,
      showVolumeOverlay,
      showHorizontalGrid,
      showVerticalGrid,
      showLastPriceLine,
    ],
  )
  const saveCurrentLayout = useCallback(
    async (name: string, saveAsNew: boolean) => {
      if (!effectiveLayoutStorage)
        throw new Error('Layout storage is unavailable.')
      const record: ChartLayoutRecord = {
        id: !saveAsNew && activeLayout ? activeLayout.id : createLayoutId(),
        name,
        updatedAt: Date.now(),
        content: serializeLayoutState(captureLayoutState()),
      }
      await effectiveLayoutStorage.save(record)
      setActiveLayout({ id: record.id, name: record.name })
    },
    [activeLayout, captureLayoutState, effectiveLayoutStorage],
  )
  const prepareLayoutRestore = useCallback(
    async (content: string) => {
      const layout = parseLayoutState(content)
      if (symbolIsControlled && layout.symbol !== currentSymbol) {
        onSymbolChange?.(layout.symbol)
        throw new Error(
          'Update the controlled symbol prop and retry restoring this layout.',
        )
      }
      let prepared: PreparedFeedSymbol | null = null
      if (feed) {
        const configuration = feedData.configuration
        if (!configuration)
          throw new Error('Wait for the datafeed to finish initializing.')
        const info =
          feedData.info?.symbol === layout.symbol
            ? feedData.info
            : await feed.resolveSymbol(layout.symbol)
        if (info.symbol !== layout.symbol)
          throw new Error('The datafeed resolved a different symbol.')
        prepared = { feed, symbol: layout.symbol, info, configuration }
      }

      return () => {
        const generation = ++layoutLoadGenerationRef.current
        if (interval === undefined) setInternalInterval(layout.interval)
        else onIntervalChange?.(layout.interval)
        selectStyle(layout.chartStyle)
        if (indicators === undefined)
          setInternalIndicators(
            normalizeIndicatorConfig(layout.indicators, definitions),
          )
        else onIndicatorsChange?.(layout.indicators)
        if (!symbolIsControlled) {
          setSymbolState({ prop: symbol, value: layout.symbol })
          if (layout.symbol !== currentSymbol) onSymbolChange?.(layout.symbol)
        }
        setThemeOverride({ prop: theme, value: layout.theme })
        setTimezoneSelection(layout.displayTimeZone)
        setSessionMode(layout.sessionMode)
        setShowOHLC(layout.showOHLC)
        setShowChange(layout.showChange)
        setShowVolume(layout.showVolume)
        setShowVolumeOverlay(layout.showVolumeOverlay)
        setShowHorizontalGrid(layout.showHorizontalGrid)
        setShowVerticalGrid(layout.showVerticalGrid)
        setShowLastPriceLine(layout.showLastPriceLine)
        setLineStyleDefaults(layout.drawingStyleDefaults ?? {})
        setIndicatorPaneHeightRatios(layout.indicatorPaneHeightRatios)
        setPreparedFeedSymbol(prepared)
        setPendingLayoutRestore({ generation, state: layout })
      }
    },
    [
      definitions,
      feed,
      feedData.configuration,
      feedData.info,
      indicators,
      interval,
      onIndicatorsChange,
      onIntervalChange,
      currentSymbol,
      onSymbolChange,
      setIndicatorPaneHeightRatios,
      setLineStyleDefaults,
      setPendingLayoutRestore,
      setPreparedFeedSymbol,
      setSessionMode,
      setShowChange,
      setShowOHLC,
      setShowVolume,
      setThemeOverride,
      setTimezoneSelection,
      selectStyle,
      symbol,
      symbolIsControlled,
      theme,
    ],
  )
  const loadLayoutRecord = useCallback(
    async (record: ChartLayoutRecord) => {
      const generation = ++layoutLoadGenerationRef.current
      const commit = await prepareLayoutRestore(record.content)
      if (generation !== layoutLoadGenerationRef.current) return
      commit()
      setActiveLayout({ id: record.id, name: record.name })
    },
    [prepareLayoutRestore],
  )
  const gridPanelControllerRef = useRef({
    capture: () => serializeLayoutState(captureLayoutState()),
    prepareRestore: prepareLayoutRestore,
    canSyncSymbol: () => feed !== undefined,
    getSymbol: () => currentSymbol,
    setSyncedSymbol: (next: string) => {
      if (!feed || next === currentSymbol) return
      onSymbolChange?.(next)
      if (!symbolIsControlled) setSymbolState({ prop: symbol, value: next })
    },
    setSyncedCrosshairTime: (time: number | null) => {
      syncedCrosshairTimeRef.current = time
    },
    setSyncedInterval: (next: Interval) => intervalFromGridRef.current(next),
    setSyncedPriceRange: (range: PriceRange) => {
      if (!isPriceRangeCompatible(range, priceRef.current.mode)) return
      setPriceScale((previous) => ({ ...previous, manualRange: { ...range } }))
    },
    setSyncedTimeRange: (range: TimeRange) =>
      timeRangeFromGridRef.current(range),
  })
  useLayoutEffect(() => {
    gridPanelControllerRef.current = {
      capture: () => serializeLayoutState(captureLayoutState()),
      prepareRestore: prepareLayoutRestore,
      canSyncSymbol: () => feed !== undefined,
      getSymbol: () => currentSymbol,
      setSyncedSymbol: (next: string) => {
        if (!feed || next === currentSymbol) return
        onSymbolChange?.(next)
        if (!symbolIsControlled) setSymbolState({ prop: symbol, value: next })
      },
      setSyncedCrosshairTime: (time: number | null) => {
        if (syncedCrosshairTimeRef.current === time) return
        syncedCrosshairTimeRef.current = time
        if (!stateRef.current.crosshair) scheduleRef.current()
      },
      setSyncedInterval: (next: Interval) => intervalFromGridRef.current(next),
      setSyncedPriceRange: (range: PriceRange) => {
        if (!isPriceRangeCompatible(range, priceRef.current.mode)) return
        setPriceScale((previous) => ({
          ...previous,
          manualRange: { ...range },
        }))
      },
      setSyncedTimeRange: (range: TimeRange) =>
        timeRangeFromGridRef.current(range),
    }
  }, [
    captureLayoutState,
    currentSymbol,
    feed,
    onSymbolChange,
    prepareLayoutRestore,
    setPriceScale,
    symbol,
    symbolIsControlled,
  ])
  useEffect(() => {
    if (!gridPanelContext) return
    const controller = {
      capture: () => gridPanelControllerRef.current.capture(),
      canSyncSymbol: () => gridPanelControllerRef.current.canSyncSymbol(),
      getSymbol: () => gridPanelControllerRef.current.getSymbol(),
      setSyncedSymbol: (next: string) =>
        gridPanelControllerRef.current.setSyncedSymbol(next),
      setSyncedCrosshairTime: (time: number | null) =>
        gridPanelControllerRef.current.setSyncedCrosshairTime(time),
      setSyncedInterval: (next: Interval) =>
        gridPanelControllerRef.current.setSyncedInterval(next),
      setSyncedPriceRange: (range: PriceRange) =>
        gridPanelControllerRef.current.setSyncedPriceRange(range),
      setSyncedTimeRange: (range: TimeRange) =>
        gridPanelControllerRef.current.setSyncedTimeRange(range),
      prepareRestore: async (content: string) => {
        const commit =
          await gridPanelControllerRef.current.prepareRestore(content)
        return () => {
          commit()
          setActiveLayout(null)
        }
      },
    }
    return gridPanelContext.register(controller)
  }, [gridPanelContext])

  const indicatorResults = useMemo(
    () =>
      calculateIndicators(replayBars, activeIndicatorConfigs, definitions, {
        timeZone: exchangeTimeZone ?? 'UTC',
        session:
          sessionMode === 'extended'
            ? feedData.info?.extendedSession
            : feedData.info?.session,
        sessionMode,
        intervalDurationMs: intervalDurationMs(currentInterval),
      }),
    [
      replayBars,
      activeIndicatorConfigs,
      definitions,
      exchangeTimeZone,
      feedData.info?.session,
      feedData.info?.extendedSession,
      sessionMode,
      currentInterval,
    ],
  )
  const separateIndicatorResults = indicatorResults.filter(
    (item) => item.definition.pane === 'separate',
  )
  const indicatorResultsRef = useRef(indicatorResults)
  const separateIndicatorCountRef = useRef(separateIndicatorResults.length)
  const indicatorPaneHeightRatiosRef = useRef(indicatorPaneHeightRatios)
  useLayoutEffect(() => {
    indicatorPaneHeightRatiosRef.current = indicatorPaneHeightRatios
  }, [indicatorPaneHeightRatios])
  const computeGeometry = useCallback(
    (
      width: number,
      height: number,
      side: PriceScaleState['side'],
      separatePaneCount: number,
      timescaleMarkCount: number,
    ) =>
      computeGeometryBase(
        width,
        height,
        side,
        separatePaneCount,
        timescaleMarkCount,
        indicatorPaneHeightRatios,
      ),
    [indicatorPaneHeightRatios],
  )
  const indicatorPaneGeometry = useMemo(
    () =>
      plotSize
        ? computeGeometry(
            plotSize.width,
            plotSize.height,
            priceScale.side,
            separateIndicatorResults.length,
            marks.timescaleMarks.length,
          )
        : null,
    [
      computeGeometry,
      marks.timescaleMarks.length,
      plotSize,
      priceScale.side,
      separateIndicatorResults.length,
    ],
  )
  // The draw loop reads the latest series and theme without being re-created.
  const displayBars = useMemo(
    () =>
      currentStyle === 'heikinAshi'
        ? heikinAshi(replayBars)
        : currentStyle === 'lineBreak'
          ? lineBreak(replayBars)
          : currentStyle === 'renko'
            ? renko(replayBars)
            : currentStyle === 'kagi'
              ? kagiBars(replayBars, currentKagiPath ?? [])
              : currentStyle === 'pointAndFigure'
                ? (currentPointAndFigure?.bars ?? [])
                : currentStyle === 'range'
                  ? (currentRangeBars ?? [])
                  : replayBars,
    [
      replayBars,
      currentStyle,
      currentKagiPath,
      currentPointAndFigure,
      currentRangeBars,
    ],
  )
  const barsRef = useRef(displayBars)
  const kagiPathRef = useRef<readonly KagiPathPoint[] | undefined>(
    currentKagiPath,
  )
  const pointAndFigureRef = useRef<PointAndFigureSeries | undefined>(
    currentPointAndFigure,
  )
  const styleRef = useRef(currentStyle)
  const themeRef = useRef(chartTheme)
  const currentAutomaticRange = () => {
    const state = stateRef.current
    const currentBars = displayBars
    if (!state.size || !currentBars.length) return rangeRef.current
    const geometry = computeGeometry(
      state.size.width,
      state.size.height,
      priceScale.side,
      separateIndicatorCountRef.current,
      marksRef.current.timescaleMarks.length,
    )
    const viewport =
      state.viewport ??
      fitLastBars(
        effectiveDefaultVisibleBars,
        createViewportBounds(geometry.plotWidth, currentBars.length),
      )
    return (
      getPriceScaleInfo({
        bars: currentBars,
        viewport,
        geometry,
        theme: chartTheme,
        chartStyle: currentStyle,
        kagiPath: currentKagiPath,
        pointAndFigure: currentPointAndFigure,
        priceScale: { ...priceScale, manualRange: null },
        indicators: indicatorResults,
      }).range ?? rangeRef.current
    )
  }
  const axisControls = {
    priceScale,
    ...availability,
    onModeChange: (mode: PriceScaleState['mode']) =>
      setPriceScale((prev) => ({ ...prev, mode, manualRange: null })),
    onToggleAuto: () =>
      setPriceScale((prev) => ({
        ...prev,
        manualRange: prev.manualRange ? null : currentAutomaticRange(),
      })),
  }
  const browseHistory = useCallback(
    (viewport: ViewportState, plotWidth: number) => {
      pendingRangeRef.current = null
      pendingWindow.current = null
      setActiveRange(null)
      setHistoryTarget(null)
      if (
        feed &&
        indexAtX(0, barsRef.current.length - 1, viewport, plotWidth) < 2
      )
        loadMore()
    },
    [feed, loadMore, setActiveRange, setHistoryTarget],
  )

  const setTimeRangeFromGrid = useCallback(
    (range: TimeRange) => {
      const state = stateRef.current
      const bars = barsRef.current
      if (!state.size || bars.length < 2) return
      const geometry = computeGeometry(
        state.size.width,
        state.size.height,
        priceRef.current.side,
        separateIndicatorCountRef.current,
        marksRef.current.timescaleMarks.length,
      )
      const bounds = createViewportBounds(geometry.plotWidth, bars.length)
      const next = viewportForTimeRange(bars, range.from, range.to, bounds)
      if (!next) return
      if (
        state.viewport &&
        Math.abs(state.viewport.barSpacing - next.barSpacing) < 1e-6 &&
        Math.abs(state.viewport.rightOffset - next.rightOffset) < 1e-6
      )
        return
      state.viewport = next
      browseHistory(next, geometry.plotWidth)
      scheduleRef.current()
    },
    [browseHistory, computeGeometry],
  )
  useLayoutEffect(() => {
    timeRangeFromGridRef.current = setTimeRangeFromGrid
  }, [setTimeRangeFromGrid])

  // The interval controls need either the chart's own data, or a controlled
  // interval so that the consumer supplies matching data.
  const intervalControlsEnabled =
    data === undefined ||
    (interval !== undefined && onIntervalChange !== undefined)

  const applyInterval = useCallback(
    (next: Interval, broadcast: boolean) => {
      if (!intervalControlsEnabled) return
      setActiveRange(null)
      onIntervalChange?.(next)
      if (interval === undefined) setInternalInterval(next)
      if (broadcast && gridPanelContext?.syncInterval)
        gridPanelContext.publishInterval(next)
    },
    [
      gridPanelContext,
      interval,
      intervalControlsEnabled,
      onIntervalChange,
      setActiveRange,
      setInternalInterval,
    ],
  )
  const selectInterval = useCallback(
    (next: Interval) => applyInterval(next, true),
    [applyInterval],
  )
  const setIntervalFromGrid = useCallback(
    (next: Interval) => applyInterval(next, false),
    [applyInterval],
  )
  useLayoutEffect(() => {
    intervalFromGridRef.current = setIntervalFromGrid
  }, [setIntervalFromGrid])

  const selectRange = useCallback(
    (tab: RangeTabId) => {
      if (!intervalControlsEnabled) return
      const range = RANGE_TABS.find((item) => item.id === tab)
      if (!range) return
      onIntervalChange?.(range.interval)
      if (gridPanelContext?.syncInterval)
        gridPanelContext.publishInterval(range.interval)
      if (interval !== undefined) {
        // A controlled chart only asks for the interval; the consumer decides
        // what the range then looks like, and no tab lights up.
        return
      }
      setInternalInterval(range.interval)
      setActiveRange({ id: tab, source })
      if (feed)
        setHistoryTarget({
          source,
          interval: range.interval,
          from: range.start(barsRef.current.at(-1)?.time ?? Date.now()),
        })
      pendingRangeRef.current = tab
      setRangeRequest((value) => value + 1)
    },
    [
      feed,
      gridPanelContext,
      interval,
      intervalControlsEnabled,
      onIntervalChange,
      setActiveRange,
      setHistoryTarget,
      setInternalInterval,
      setRangeRequest,
      source,
    ],
  )

  const draw = useCallback(() => {
    const state = stateRef.current
    const main = mainRef.current
    const overlay = overlayRef.current
    if (!state.size || !main || !overlay) return
    const chart = themeRef.current
    const series = barsRef.current
    const dpr = window.devicePixelRatio || 1
    const { width, height } = state.size
    for (const canvas of [main, overlay]) {
      const physicalWidth = Math.round(width * dpr)
      const physicalHeight = Math.round(height * dpr)
      if (canvas.width !== physicalWidth || canvas.height !== physicalHeight) {
        canvas.width = physicalWidth
        canvas.height = physicalHeight
      }
    }
    const timescaleMarkCount = marksRef.current.timescaleMarks.length
    const geometry = computeGeometry(
      width,
      height,
      priceRef.current.side,
      separateIndicatorCountRef.current,
      timescaleMarkCount,
    )
    if (geometry.plotWidth <= 0 || geometry.plotHeight <= 0) return
    if (!state.viewport) {
      state.viewport = fitLastBars(
        effectiveDefaultVisibleBars,
        createViewportBounds(geometry.plotWidth, series.length),
      )
    }
    const viewport = state.viewport
    const latestBarVisible =
      series.length > 0 &&
      visibleIndexRange(series.length, viewport, geometry.plotWidth).last >=
        series.length - 1
    const shouldShowGoToLatest =
      series.length > 0 && !replayContextActive && !latestBarVisible
    setShowGoToLatest((previous) =>
      previous === shouldShowGoToLatest ? previous : shouldShowGoToLatest,
    )
    const nextMarkRange = getVisibleTimeRange(
      series,
      viewport,
      geometry.plotWidth,
    )
    if (
      nextMarkRange?.from !== markRangeRef.current?.from ||
      nextMarkRange?.to !== markRangeRef.current?.to
    ) {
      markRangeRef.current = nextMarkRange
      setMarkRange(nextMarkRange)
    }
    const input = {
      bars: series,
      showVolumeOverlay,
      showHorizontalGrid,
      showVerticalGrid,
      showLastPriceLine,
      sourceBars: replayBars,
      kagiPath: kagiPathRef.current,
      pointAndFigure: pointAndFigureRef.current,
      viewport,
      geometry,
      theme: chart,
      chartStyle: styleRef.current,
      priceScale: priceRef.current,
      comparisons: comparisonSeriesRef.current,
      indicators: indicatorResultsRef.current,
      priceAlerts: priceAlertsRef.current,
      drawings: drawingStateRef.current.objects,
      drawingPreview: drawingPreviewRef.current,
      selectedDrawingId: drawingStateRef.current.selectedId,
      hideDrawings: drawingStateRef.current.hideAll,
      lockAllDrawings: drawingStateRef.current.lockAll,
      displayTimeZone: displayTimeZoneRef.current,
      watermark,
      pricePrecision,
      symbolPricePrecision,
      crosshairColor,
      crosshairLineStyle,
    }
    const syncedCrosshairRelativeX = state.crosshair
      ? null
      : syncedCrosshairXAtTime(
          series,
          viewport,
          geometry.plotWidth,
          syncedCrosshairTimeRef.current ?? Number.NaN,
        )
    const syncedCrosshairX =
      syncedCrosshairRelativeX === null
        ? null
        : geometry.plotX + syncedCrosshairRelativeX
    const { canLog, canRelative, range } = getPriceScaleInfo(input)
    rangeRef.current = range
    setAvailability((prev) =>
      prev.canLog === canLog && prev.canRelative === canRelative
        ? prev
        : { canLog, canRelative },
    )
    const { mode } = input.priceScale
    if (
      (mode === 'log' && !canLog) ||
      ((mode === 'percent' || mode === 'indexed100') && !canRelative)
    ) {
      input.priceScale = {
        ...input.priceScale,
        mode: 'regular',
        manualRange: null,
      }
      setPriceScale(input.priceScale)
    }
    const ctx = main.getContext('2d')
    if (ctx) {
      drawingSceneRef.current = prepareScene(input)
      markOverlayRef.current?.update(drawingSceneRef.current)
      ctx.setTransform(main.width / width, 0, 0, main.height / height, 0, 0)
      renderMain(ctx, input)
    }
    const overlayCtx = overlay.getContext('2d')
    if (overlayCtx) {
      overlayCtx.setTransform(
        overlay.width / width,
        0,
        0,
        overlay.height / height,
        0,
        0,
      )
      renderOverlay(overlayCtx, {
        ...input,
        crosshair: state.crosshair,
        syncedCrosshairX,
        measurement: measurementRef.current,
      })
    }
    // The legend follows the bar under the pointer, or the last bar.
    let hoveredIndex: number | null = null
    const legendCrosshairX =
      state.crosshair?.x ??
      (syncedCrosshairX === null ? undefined : syncedCrosshairX)
    if (legendCrosshairX !== undefined && series.length > 0) {
      const index = Math.round(
        indexAtX(
          legendCrosshairX - geometry.plotX,
          series.length - 1,
          viewport,
          geometry.plotWidth,
        ),
      )
      const hovered = Math.min(series.length - 1, Math.max(0, index))
      hoveredIndex = hovered
      legendRef.current?.update(
        series[hovered],
        hovered > 0 ? series[hovered - 1].close : null,
      )
      indicatorLegendRef.current?.update(
        sourceIndexAtOrBefore(replayBars, series[hovered]!.time),
      )
    } else {
      legendRef.current?.update(null, null)
      const lastTime = series.at(-1)?.time
      indicatorLegendRef.current?.update(
        lastTime === undefined
          ? -1
          : sourceIndexAtOrBefore(replayBars, lastTime),
      )
    }
    comparisonLegendRef.current?.update(
      drawingSceneRef.current?.comparisonLines ?? [],
      hoveredIndex,
    )
    let crosshairEvent: CrosshairMoveEvent | null = null
    if (
      hoveredIndex !== null &&
      legendCrosshairX !== undefined &&
      legendCrosshairX >= geometry.plotX &&
      legendCrosshairX < geometry.plotX + geometry.plotWidth
    ) {
      const displayBar = series[hoveredIndex]
      const sourceBar =
        displayBar && replayBars.length > 0
          ? replayBars[sourceIndexAtOrBefore(replayBars, displayBar.time)]
          : undefined
      if (sourceBar) {
        const localY = state.crosshair?.y
        const localPrice =
          localY !== undefined && localY >= 0 && localY < geometry.plotHeight
            ? drawingSceneRef.current?.scale.fromY(localY)
            : null
        crosshairEvent = {
          time: sourceBar.time,
          bar: sourceBar,
          price:
            localPrice !== null &&
            localPrice !== undefined &&
            Number.isFinite(localPrice)
              ? localPrice
              : null,
        }
      }
    }
    const previousCrosshairEvent = lastCrosshairMoveRef.current
    const sameCrosshairEvent =
      previousCrosshairEvent === crosshairEvent ||
      (previousCrosshairEvent !== undefined &&
        previousCrosshairEvent !== null &&
        crosshairEvent !== null &&
        previousCrosshairEvent.time === crosshairEvent.time &&
        previousCrosshairEvent.price === crosshairEvent.price &&
        previousCrosshairEvent.bar.open === crosshairEvent.bar.open &&
        previousCrosshairEvent.bar.high === crosshairEvent.bar.high &&
        previousCrosshairEvent.bar.low === crosshairEvent.bar.low &&
        previousCrosshairEvent.bar.close === crosshairEvent.bar.close &&
        previousCrosshairEvent.bar.volume === crosshairEvent.bar.volume)
    if (previousCrosshairEvent === undefined) {
      lastCrosshairMoveRef.current = crosshairEvent
      if (crosshairEvent) onCrosshairMove?.(crosshairEvent)
    } else if (!sameCrosshairEvent) {
      lastCrosshairMoveRef.current = crosshairEvent
      onCrosshairMove?.(crosshairEvent)
    }
  }, [
    computeGeometry,
    effectiveDefaultVisibleBars,
    onCrosshairMove,
    crosshairColor,
    crosshairLineStyle,
    replayBars,
    replayContextActive,
    setPriceScale,
    pricePrecision,
    symbolPricePrecision,
    showVolumeOverlay,
    showHorizontalGrid,
    showVerticalGrid,
    showLastPriceLine,
    watermark,
  ])

  const schedule = useCallback(() => {
    if (frameRef.current !== null) return
    const run = () => {
      frameRef.current = null
      const state = stateRef.current
      const bars = barsRef.current
      if (state.size && bars.length > 1) {
        const geometry = computeGeometry(
          state.size.width,
          state.size.height,
          priceRef.current.side,
          separateIndicatorCountRef.current,
          marksRef.current.timescaleMarks.length,
        )
        const propViewport = controlledVisibleViewportRef.current
        if (state.viewport) {
          const range = getVisibleTimeRange(
            bars,
            state.viewport,
            geometry.plotWidth,
          )
          if (
            range &&
            onVisibleTimeRangeChange &&
            (!visibleTimeRangeIsControlled || propViewport !== null) &&
            (lastVisibleTimeRangeRef.current?.from !== range.from ||
              lastVisibleTimeRangeRef.current?.to !== range.to)
          ) {
            lastVisibleTimeRangeRef.current = range
            onVisibleTimeRangeChange(range)
          }
        }
        if (visibleTimeRangeIsControlled && propViewport) {
          state.viewport = { ...propViewport }
          lastVisibleTimeRangeRef.current =
            getVisibleTimeRange(bars, state.viewport, geometry.plotWidth) ??
            lastVisibleTimeRangeRef.current
        }
      }
      draw()
    }
    frameRef.current =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(run)
        : (window.setTimeout(run, 0) as unknown as number)
  }, [
    computeGeometry,
    draw,
    onVisibleTimeRangeChange,
    visibleTimeRangeIsControlled,
  ])
  useLayoutEffect(() => {
    scheduleRef.current = schedule
  }, [schedule])

  const goToLatest = useCallback(() => {
    const state = stateRef.current
    const series = barsRef.current
    if (replayContextActive || !state.size || !state.viewport || !series.length)
      return
    const geometry = computeGeometry(
      state.size.width,
      state.size.height,
      priceRef.current.side,
      separateIndicatorCountRef.current,
      marksRef.current.timescaleMarks.length,
    )
    if (geometry.plotWidth <= 0) return
    const bounds = createViewportBounds(geometry.plotWidth, series.length)
    const viewport = clampViewport(
      { ...state.viewport, rightOffset: 0.5 },
      bounds,
    )
    state.viewport = viewport
    state.crosshair = null
    pendingRangeRef.current = null
    pendingWindow.current = null
    pendingGoToRef.current = null
    setActiveRange(null)
    if (gridPanelContext?.syncTimeScale) {
      const range = getVisibleTimeRange(series, viewport, geometry.plotWidth)
      if (range) gridPanelContext.publishTimeRange(range)
    }
    schedule()
  }, [
    computeGeometry,
    gridPanelContext,
    replayContextActive,
    schedule,
    setActiveRange,
  ])

  const clearAllDrawings = useCallback(() => {
    drawingPreviewRef.current = null
    brushDrawingRef.current = null
    polylineDrawingRef.current = null
    pendingPolylineTouchTapRef.current = null
    lastPolylineTouchTapRef.current = null
    rectangleGestureRef.current = null
    updateDrawingState((previous) => ({
      ...previous,
      objects: [],
      selectedId: null,
    }))
    schedule()
  }, [schedule, updateDrawingState])

  const beginReplaySelection = useCallback(() => {
    if (bars.length < 2) return
    setReplaySessionKey(replayKey)
    setReplayIndex(null)
    setReplayPlaying(false)
    setReplaySelecting(true)
  }, [bars.length, replayKey])

  const beginReplayAt = useCallback(
    (index: number) => {
      if (bars.length < 2) return
      const currentViewport = stateRef.current.viewport
      replayViewportRef.current = currentViewport
        ? { ...currentViewport }
        : null
      setReplaySessionKey(replayKey)
      setReplayIndex(Math.max(0, Math.min(bars.length - 1, Math.floor(index))))
      setReplayPlaying(false)
      setReplaySelecting(false)
      schedule()
    },
    [bars.length, replayKey, schedule],
  )

  const cancelReplaySelection = useCallback(() => {
    setReplaySessionKey(null)
    setReplaySelecting(false)
  }, [])

  const toggleReplayPlaying = useCallback(() => {
    if (activeReplayIndex === null || activeReplayIndex >= bars.length - 1) {
      setReplayPlaying(false)
      return
    }
    setReplayPlaying(!activeReplayPlaying)
  }, [activeReplayIndex, activeReplayPlaying, bars.length])

  const stepReplay = useCallback(() => {
    setReplayPlaying(false)
    if (activeReplayIndex !== null)
      setReplayIndex(Math.min(bars.length - 1, activeReplayIndex + 1))
  }, [activeReplayIndex, bars.length])

  const exitReplay = useCallback(() => {
    setReplaySessionKey(null)
    setReplayPlaying(false)
    setReplaySelecting(false)
    setReplayIndex(null)
    const savedViewport = replayViewportRef.current
    replayViewportRef.current = null
    stateRef.current.viewport = savedViewport ? { ...savedViewport } : null
    schedule()
  }, [schedule])

  useEffect(() => {
    if (!activeReplayPlaying || activeReplayIndex === null) return
    const next = Math.min(bars.length - 1, activeReplayIndex + 1)
    const timer = window.setTimeout(() => {
      setReplayIndex(next)
      if (next >= bars.length - 1) setReplayPlaying(false)
    }, replayDelayMs(replaySpeed))
    return () => window.clearTimeout(timer)
  }, [activeReplayIndex, activeReplayPlaying, bars.length, replaySpeed])

  const clearMeasurement = useCallback(() => {
    if (!measurementRef.current && drawingStateRef.current.tool !== 'measure')
      return false
    measurementRef.current = null
    if (drawingStateRef.current.tool === 'measure')
      updateDrawingState((previous) => ({ ...previous, tool: 'cursor' }))
    schedule()
    return true
  }, [schedule, updateDrawingState])

  const undoDrawing = useCallback(() => {
    const history = drawingHistoryRef.current
    if (history.source !== source) return
    const result = undoDrawingHistory(history.history, {
      objects: drawingStateRef.current.objects,
      selectedId: drawingStateRef.current.selectedId,
    })
    if (!result.snapshot) return
    const nextHistoryState = { source, history: result.history }
    drawingHistoryRef.current = nextHistoryState
    setDrawingHistoryState(nextHistoryState)
    updateDrawingState(
      (previous) => ({ ...previous, ...result.snapshot! }),
      false,
    )
  }, [source, updateDrawingState])

  const redoDrawing = useCallback(() => {
    const history = drawingHistoryRef.current
    if (history.source !== source) return
    const result = redoDrawingHistory(history.history, {
      objects: drawingStateRef.current.objects,
      selectedId: drawingStateRef.current.selectedId,
    })
    if (!result.snapshot) return
    const nextHistoryState = { source, history: result.history }
    drawingHistoryRef.current = nextHistoryState
    setDrawingHistoryState(nextHistoryState)
    updateDrawingState(
      (previous) => ({ ...previous, ...result.snapshot! }),
      false,
    )
  }, [source, updateDrawingState])

  const onRootKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (activeDialog !== null) return
      if (event.key === 'Escape' && clearMeasurement()) {
        event.preventDefault()
        return
      }
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.matches('input, textarea, select, [contenteditable="true"]'))
      )
        return
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return

      const key = event.key.toLowerCase()
      if (key === 'k' && !event.shiftKey) {
        event.preventDefault()
        openQuickSearch(
          target instanceof HTMLElement
            ? target
            : quickSearchTriggerRef.current,
        )
        return
      }
      if (key === 'z') {
        const redo = event.shiftKey
        if (redo ? !canRedo : !canUndo) return
        event.preventDefault()
        if (redo) redoDrawing()
        else undoDrawing()
      } else if (
        key === 'y' &&
        event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        canRedo
      ) {
        event.preventDefault()
        redoDrawing()
      }
    },
    [
      activeDialog,
      canRedo,
      canUndo,
      clearMeasurement,
      openQuickSearch,
      redoDrawing,
      undoDrawing,
    ],
  )

  useEffect(() => {
    const pending = pendingLayoutRestore
    if (!pending || pending.generation !== layoutLoadGenerationRef.current)
      return
    if (currentSymbol !== pending.state.symbol) return
    if (feed && feedData.info?.symbol !== pending.state.symbol) return

    const restore = () => {
      if (pending.generation !== layoutLoadGenerationRef.current) return
      stateRef.current.viewport = null
      stateRef.current.crosshair = null
      pendingWindow.current = null
      pendingRangeRef.current = null
      markRangeRef.current = null
      const drawings: DrawingState = {
        ...EMPTY_DRAWING_STATE,
        objects: pending.state.drawings,
        stayInDrawingMode: pending.state.stayInDrawingMode,
        magnetMode: pending.state.magnetMode,
        lockAll: pending.state.lockAll,
        hideAll: pending.state.hideAll,
      }
      const emptyHistoryState = { source, history: createDrawingHistory() }
      drawingHistoryRef.current = emptyHistoryState
      setDrawingHistoryState(emptyHistoryState)
      drawingStateRef.current = drawings
      setDrawingStore({ source, state: drawings })
      setPriceScale(pending.state.priceScale)
      setComparisonSymbols(pending.state.comparisonSymbols)
      setComparisonGeneration((generation) => generation + 1)
      setActiveRange(null)
      setHistoryTarget(null)
      setMarkRange(null)
      setSelectedIndicatorId(null)
      setPendingLayoutRestore(null)
      schedule()
    }
    const frame =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(restore)
        : (window.setTimeout(restore, 0) as unknown as number)
    return () => {
      if (typeof cancelAnimationFrame === 'function')
        cancelAnimationFrame(frame)
      else window.clearTimeout(frame)
    }
  }, [
    currentSymbol,
    feed,
    feedData.info?.symbol,
    pendingLayoutRestore,
    schedule,
    setPriceScale,
    source,
  ])

  useEffect(() => {
    marksRef.current = marks
    schedule()
  }, [marks, schedule])

  const commitDrawing = useCallback(
    (type: DrawingType, anchors: readonly DrawingAnchor[], text?: string) => {
      if (anchors.length === 0) return
      if ((type === 'text' || type === 'callout') && !text?.trim()) return
      if (type === 'priceNote' && text === undefined) return
      if (
        type === 'polyline' &&
        (anchors.length < 2 ||
          !anchors[0] ||
          !anchors.some(
            (anchor) =>
              anchor.time !== anchors[0]!.time ||
              anchor.price !== anchors[0]!.price,
          ))
      ) {
        drawingPreviewRef.current = null
        polylineDrawingRef.current = null
        schedule()
        return
      }
      if (type === 'arrowLine') {
        const scene = drawingSceneRef.current
        const first = anchors[0]
        const second = anchors[1]
        const viewport = stateRef.current.viewport ?? scene?.viewport
        const firstPoint =
          scene && first && viewport
            ? drawingAnchorToPoint(
                first,
                barsRef.current,
                viewport,
                scene.geometry,
                scene.scale,
              )
            : null
        const secondPoint =
          scene && second && viewport
            ? drawingAnchorToPoint(
                second,
                barsRef.current,
                viewport,
                scene.geometry,
                scene.scale,
              )
            : null
        if (
          !firstPoint ||
          !secondPoint ||
          !arrowLineGeometryFor(firstPoint, secondPoint)
        ) {
          drawingPreviewRef.current = null
          schedule()
          return
        }
      }
      if (type === 'doubleTopBottomPattern' && !doubleTopBottomKind(anchors)) {
        drawingPreviewRef.current = null
        rectangleGestureRef.current = null
        schedule()
        return
      }
      if (
        type === 'elliottImpulseWave' &&
        !isElliottImpulseWaveTimeOrderValid(anchors)
      ) {
        drawingPreviewRef.current = null
        rectangleGestureRef.current = null
        schedule()
        return
      }
      if (
        type === 'elliottCorrectionWave' &&
        !isElliottCorrectionWaveTimeOrderValid(anchors)
      ) {
        drawingPreviewRef.current = null
        rectangleGestureRef.current = null
        schedule()
        return
      }
      const defaultStyle = isLineStyleDrawingType(type)
        ? lineStyleDefaults[type]
        : undefined
      const id = `drawing-${++drawingSequenceRef.current}`
      const object: DrawingObject = {
        id,
        type,
        anchors,
        style: defaultStyle ?? {
          color: chartTheme.crosshairColor,
          lineWidth: type === 'highlighter' ? 8 : 1.5,
          ...(isLineStyleDrawingType(type)
            ? { lineStyle: 'solid' as const }
            : {}),
        },
        ...(type === 'text' || type === 'callout' || type === 'priceNote'
          ? { text: (text ?? '').trim() }
          : {}),
        ...(type === 'fibonacciRetracement'
          ? { fibLevels: createDefaultFibonacciLevels() }
          : {}),
        locked: drawingStateRef.current.lockAll,
        hidden: false,
      }
      drawingPreviewRef.current = null
      brushDrawingRef.current = null
      polylineDrawingRef.current = null
      pendingPolylineTouchTapRef.current = null
      lastPolylineTouchTapRef.current = null
      rectangleGestureRef.current = null
      updateDrawingState((previous) => ({
        ...previous,
        objects: [
          ...previous.objects.filter(
            (item) => type !== 'priceRange' || item.type !== 'priceRange',
          ),
          object,
        ],
        selectedId: id,
        tool: previous.stayInDrawingMode ? type : 'cursor',
      }))
      schedule()
    },
    [
      chartTheme.crosshairColor,
      lineStyleDefaults,
      schedule,
      updateDrawingState,
    ],
  )

  const finishPolyline = useCallback(() => {
    const anchors = polylineDrawingRef.current
    if (!anchors) return false
    polylineDrawingRef.current = null
    pendingPolylineTouchTapRef.current = null
    lastPolylineTouchTapRef.current = null
    drawingPreviewRef.current = null
    commitDrawing('polyline', anchors)
    schedule()
    return true
  }, [commitDrawing, schedule])

  const selectDrawing = useCallback(
    (id: string) =>
      updateDrawingState((previous) => ({ ...previous, selectedId: id })),
    [updateDrawingState],
  )
  const removeDrawing = useCallback(
    (id: string) =>
      updateDrawingState((previous) => ({
        ...previous,
        objects: previous.objects.filter((object) => object.id !== id),
        selectedId: previous.selectedId === id ? null : previous.selectedId,
      })),
    [updateDrawingState],
  )
  const toggleDrawing = useCallback(
    (id: string, key: 'hidden' | 'locked') =>
      updateDrawingState((previous) => ({
        ...previous,
        objects: previous.objects.map((object) =>
          object.id === id ? { ...object, [key]: !object[key] } : object,
        ),
      })),
    [updateDrawingState],
  )
  const updateTextDrawing = useCallback(
    (id: string, text: string) =>
      updateDrawingState((previous) => {
        const target = previous.objects.find((object) => object.id === id)
        if (
          (target?.type !== 'text' &&
            target?.type !== 'callout' &&
            target?.type !== 'priceNote') ||
          target.text === text
        )
          return previous
        return {
          ...previous,
          objects: previous.objects.map((object) =>
            object.id === id ? { ...object, text } : object,
          ),
        }
      }),
    [updateDrawingState],
  )
  const updateDrawingStyle = useCallback(
    (
      id: string,
      style: DrawingObject['style'],
      useForFutureDrawings = false,
    ) => {
      const target = drawingStateRef.current.objects.find(
        (object) => object.id === id,
      )
      updateDrawingState((previous) => {
        const target = previous.objects.find((object) => object.id === id)
        if (
          !target ||
          (target.style.color === style.color &&
            target.style.lineWidth === style.lineWidth &&
            target.style.lineStyle === style.lineStyle)
        )
          return previous
        return {
          ...previous,
          objects: previous.objects.map((object) =>
            object.id === id ? { ...object, style } : object,
          ),
        }
      })
      if (useForFutureDrawings && target && isLineStyleDrawingType(target.type))
        setLineStyleDefaults((previous) => ({
          ...previous,
          [target.type]: style,
        }))
    },
    [updateDrawingState],
  )
  const resetLineStyleDefault = useCallback((type: LineStyleDrawingType) => {
    setLineStyleDefaults((previous) => {
      if (previous[type] === undefined) return previous
      const next = { ...previous }
      delete next[type]
      return next
    })
  }, [])

  useEffect(() => {
    priceRef.current = priceScale
    schedule()
  }, [priceScale, schedule])

  useEffect(() => {
    displayTimeZoneRef.current = displayTimeZone
    schedule()
  }, [displayTimeZone, schedule])

  useEffect(() => {
    schedule()
  }, [drawingState, schedule])

  useLayoutEffect(() => {
    drawingStateRef.current = drawingState
    if (drawingHistoryRef.current.source !== source)
      drawingHistoryRef.current = { source, history: createDrawingHistory() }
  }, [drawingState, source])

  useLayoutEffect(() => {
    drawingPreviewRef.current = null
    brushDrawingRef.current = null
    polylineDrawingRef.current = null
    pendingPolylineTouchTapRef.current = null
    lastPolylineTouchTapRef.current = null
    drawingDragRef.current = null
    rectangleGestureRef.current = null
    measurementRef.current = null
  }, [source])

  useEffect(() => {
    stateRef.current.axisDrag = null
  }, [currentInterval, currentStyle, source])

  useEffect(() => {
    barsRef.current = displayBars
    kagiPathRef.current = currentKagiPath
    pointAndFigureRef.current = currentPointAndFigure
    styleRef.current = currentStyle
    themeRef.current = chartTheme
    indicatorResultsRef.current = indicatorResults
    comparisonSeriesRef.current = displayComparisonSeries
    separateIndicatorCountRef.current = separateIndicatorResults.length
    schedule()
  }, [
    displayBars,
    currentKagiPath,
    currentPointAndFigure,
    currentStyle,
    chartTheme,
    displayComparisonSeries,
    indicatorResults,
    separateIndicatorResults.length,
    schedule,
  ])

  useLayoutEffect(() => {
    if (visibleTimeRange === undefined) {
      controlledVisibleViewportRef.current = null
      return
    }
    const state = stateRef.current
    const bars = displayBars
    if (!state.size || bars.length < 2) {
      controlledVisibleViewportRef.current = null
      return
    }
    const geometry = computeGeometry(
      state.size.width,
      state.size.height,
      priceScale.side,
      separateIndicatorCountRef.current,
      marks.timescaleMarks.length,
    )
    const bounds = createViewportBounds(geometry.plotWidth, bars.length)
    const next = viewportForTimeRange(
      bars,
      visibleTimeRange.from,
      visibleTimeRange.to,
      bounds,
    )
    if (!next) {
      const fallback =
        state.viewport ?? fitLastBars(effectiveDefaultVisibleBars, bounds)
      controlledVisibleViewportRef.current = fallback
      state.viewport = { ...fallback }
      lastVisibleTimeRangeRef.current =
        getVisibleTimeRange(bars, fallback, geometry.plotWidth) ?? null
      return
    }
    const currentRange = state.viewport
      ? getVisibleTimeRange(bars, state.viewport, geometry.plotWidth)
      : null
    controlledVisibleViewportRef.current = next
    if (
      currentRange &&
      currentRange.from === visibleTimeRange.from &&
      currentRange.to === visibleTimeRange.to
    ) {
      lastVisibleTimeRangeRef.current = currentRange
      return
    }
    state.viewport = { ...next }
    state.crosshair = null
    pendingRangeRef.current = null
    pendingWindow.current = null
    setActiveRange(null)
    lastVisibleTimeRangeRef.current =
      getVisibleTimeRange(bars, next, geometry.plotWidth) ?? visibleTimeRange
    scheduleRef.current()
  }, [
    visibleTimeRange,
    plotSize,
    displayBars,
    priceScale.side,
    marks.timescaleMarks.length,
    computeGeometry,
    effectiveDefaultVisibleBars,
  ])

  useEffect(() => {
    const state = stateRef.current
    const applied = appliedRef.current
    const sameSource = applied?.source === source
    const pendingRange = feed
      ? selectedRange
      : pendingRangeRef.current && selectedRange
    if (!sameSource) pendingWindow.current = null
    if (
      sameSource &&
      feed &&
      applied.interval !== currentInterval &&
      !pendingRange &&
      state.size &&
      state.viewport &&
      applied.bars.length
    ) {
      const window = getVisibleTimeRange(
        applied.bars,
        state.viewport,
        computeGeometry(
          state.size.width,
          state.size.height,
          priceRef.current.side,
          separateIndicatorCountRef.current,
          marksRef.current.timescaleMarks.length,
        ).plotWidth,
      )
      pendingWindow.current = window
      if (window)
        queueMicrotask(() =>
          setHistoryTarget({
            source,
            interval: currentInterval,
            from: window.from,
          }),
        )
    }
    const waiting = feed && feedData.loading
    if (!waiting) pendingRangeRef.current = null
    const seriesChanged = applied !== null && applied.bars !== bars
    const incremental =
      feed &&
      sameSource &&
      applied.interval === currentInterval &&
      applied.bars.length > 0
    if (
      !sameSource ||
      seriesChanged ||
      pendingRange !== null ||
      pendingWindow.current
    ) {
      let next: ViewportState | null = null
      if (state.size) {
        const { plotWidth } = computeGeometry(
          state.size.width,
          state.size.height,
          priceRef.current.side,
          separateIndicatorCountRef.current,
          marksRef.current.timescaleMarks.length,
        )
        const bounds = createViewportBounds(plotWidth)
        if (pendingRange && !waiting) {
          next = rangeViewport(pendingRange, bars, plotWidth)
        } else if (pendingWindow.current && !waiting && feed) {
          const { from, to } = pendingWindow.current
          next = viewportForTimeRange(bars, from, to, bounds)
          pendingWindow.current = null
        } else if (
          incremental &&
          state.viewport &&
          (applied.bars.length >= effectiveDefaultVisibleBars ||
            applied.bars[0].time === bars[0]?.time)
        ) {
          next = viewportAfterUpdate(state.viewport, applied.bars, bars)
        } else if (
          seriesChanged &&
          applied &&
          !feed &&
          data === undefined &&
          applied.interval !== currentInterval &&
          state.viewport
        ) {
          // A new interval keeps the time range that was visible, as long as
          // the new series reaches back that far.
          const range = getVisibleTimeRange(
            applied.bars,
            state.viewport,
            plotWidth,
          )
          if (range)
            next = viewportForTimeRange(bars, range.from, range.to, bounds)
        }
      }
      // `null` makes the next draw fit the default view.
      state.viewport = next
      if (!incremental) state.crosshair = null
      appliedRef.current = { bars, interval: currentInterval, source }
    }
    schedule()
    return () => {
      if (frameRef.current !== null) {
        if (typeof cancelAnimationFrame === 'function')
          cancelAnimationFrame(frameRef.current)
        else window.clearTimeout(frameRef.current)
        frameRef.current = null
      }
    }
  }, [
    bars,
    currentInterval,
    data,
    rangeRequest,
    schedule,
    feed,
    feedData.loading,
    source,
    selectedRange,
    computeGeometry,
    effectiveDefaultVisibleBars,
  ])

  useEffect(() => {
    const element = plotRef.current
    if (!element) return
    const measure = () => {
      const state = stateRef.current
      const width = element.clientWidth
      const height = element.clientHeight
      if (width > 0 && height > 0) {
        if (state.size?.width !== width || state.size?.height !== height) {
          if (state.size?.width !== width && selectedRange) {
            state.viewport = rangeViewport(
              selectedRange,
              barsRef.current,
              computeGeometry(
                width,
                height,
                priceRef.current.side,
                separateIndicatorCountRef.current,
                marksRef.current.timescaleMarks.length,
              ).plotWidth,
            )
          }
          state.size = { width, height }
          setPlotSize((previous) =>
            previous?.width === width && previous.height === height
              ? previous
              : { width, height },
          )
          schedule()
        }
      }
    }
    measure()
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure)
      observer.observe(element)
      return () => observer.disconnect()
    }
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [computeGeometry, schedule, selectedRange])

  useEffect(() => {
    schedule()
  }, [indicatorPaneHeightRatios, schedule])

  useEffect(() => {
    const canvas = overlayRef.current
    if (!canvas) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const state = stateRef.current
      if (!state.viewport || !state.size) return
      const geometry = computeGeometry(
        state.size.width,
        state.size.height,
        priceRef.current.side,
        separateIndicatorCountRef.current,
        marksRef.current.timescaleMarks.length,
      )
      const bounds = createViewportBounds(
        geometry.plotWidth,
        barsRef.current.length,
      )
      const rect = canvas.getBoundingClientRect()
      const anchorX =
        event.clientX -
        rect.left -
        (priceRef.current.side === 'left' ? CHART_LAYOUT.priceAxisWidth : 0)
      if (anchorX < 0 || anchorX >= geometry.plotWidth) return
      // Scrolling up (negative deltaY) zooms in: bars get wider.
      const factor = event.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR
      state.viewport = clampViewport(
        zoomViewport(state.viewport, anchorX, factor, bounds),
        bounds,
      )
      browseHistory(state.viewport, geometry.plotWidth)
      if (
        gridPanelContext?.syncTimeScale &&
        drawingStateRef.current.tool === 'cursor'
      ) {
        const range = getVisibleTimeRange(
          barsRef.current,
          state.viewport,
          geometry.plotWidth,
        )
        if (range) gridPanelContext.publishTimeRange(range)
      }
      schedule()
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [browseHistory, computeGeometry, gridPanelContext, schedule])

  const onAxis = (event: {
    currentTarget: HTMLCanvasElement
    clientX: number
    clientY: number
  }) => {
    const size = stateRef.current.size
    if (!size) return false
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    return (
      y >= 0 &&
      y <
        computeGeometry(
          size.width,
          size.height,
          priceScale.side,
          separateIndicatorCountRef.current,
          marksRef.current.timescaleMarks.length,
        ).plotHeight &&
      x >= 0 &&
      x < size.width &&
      (priceScale.side === 'left'
        ? x < CHART_LAYOUT.priceAxisWidth
        : x >= size.width - CHART_LAYOUT.priceAxisWidth)
    )
  }

  const paneRatiosForHeights = (
    heights: readonly number[],
    totalHeight: number,
    previous?: readonly number[],
  ): number[] => {
    const count = separateIndicatorResults.length
    if (!(totalHeight > 0) || count === 0) return []
    const defaultLayout = layoutIndicatorPanes(totalHeight, count)
    const defaultRatio =
      (defaultLayout.panes[0]?.height ?? PANE_MIN_HEIGHT) / totalHeight
    const ratios = Array.from(
      { length: count },
      (_, index) => previous?.[index] ?? defaultRatio,
    )
    heights.forEach((height, index) => {
      if (index < ratios.length) ratios[index] = height / totalHeight
    })
    return ratios
  }
  const applyPaneResize = (
    index: number,
    deltaY: number,
    heights: readonly number[],
    totalHeight: number,
    previousRatios?: readonly number[],
  ) => {
    const next = resizeIndicatorPaneHeights(heights, index, deltaY, totalHeight)
    setIndicatorPaneHeightRatios(
      paneRatiosForHeights(next, totalHeight, previousRatios),
    )
    scheduleRef.current()
  }
  const onPaneSeparatorPointerDown = (
    separatorIndex: number,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (event.button !== 0 || !indicatorPaneGeometry) return
    event.preventDefault()
    event.stopPropagation()
    paneResizeRef.current = {
      separatorIndex,
      startY: event.clientY,
      heights: indicatorPaneGeometry.indicatorPanes.map((pane) => pane.height),
      baseRatios: paneRatiosForHeights(
        indicatorPaneGeometry.indicatorPanes.map((pane) => pane.height),
        indicatorPaneGeometry.plotTotalHeight,
        indicatorPaneHeightRatiosRef.current,
      ),
      totalPlotHeight: indicatorPaneGeometry.plotTotalHeight,
    }
    setActivePaneSeparator(separatorIndex)
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Pointer capture is optional; pointer events still resize the pane.
    }
  }
  const onPaneSeparatorPointerMove = (
    separatorIndex: number,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    const resize = paneResizeRef.current
    if (!resize || resize.separatorIndex !== separatorIndex) return
    event.preventDefault()
    event.stopPropagation()
    applyPaneResize(
      separatorIndex,
      event.clientY - resize.startY,
      resize.heights,
      resize.totalPlotHeight,
      resize.baseRatios,
    )
  }
  const onPaneSeparatorPointerEnd = (
    separatorIndex: number,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (paneResizeRef.current?.separatorIndex !== separatorIndex) return
    paneResizeRef.current = null
    setActivePaneSeparator(null)
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // Nothing to release after pointer capture ends.
    }
  }
  const onPaneSeparatorKeyDown = (
    separatorIndex: number,
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) => {
    const deltaY =
      event.key === 'ArrowUp' ? -8 : event.key === 'ArrowDown' ? 8 : 0
    if (deltaY === 0 || !indicatorPaneGeometry) return
    event.preventDefault()
    event.stopPropagation()
    applyPaneResize(
      separatorIndex,
      deltaY,
      indicatorPaneGeometry.indicatorPanes.map((pane) => pane.height),
      indicatorPaneGeometry.plotTotalHeight,
      paneRatiosForHeights(
        indicatorPaneGeometry.indicatorPanes.map((pane) => pane.height),
        indicatorPaneGeometry.plotTotalHeight,
        indicatorPaneHeightRatiosRef.current,
      ),
    )
  }

  const touchZoneAt = (
    event: ReactPointerEvent<HTMLCanvasElement>,
    point: TouchPoint,
  ): TouchZone | null => {
    const geometry = drawingSceneRef.current?.geometry
    if (!geometry) return null
    if (onAxis(event)) return 'priceAxis'
    if (point.y >= geometry.timeAxisY && point.y < geometry.height)
      return 'timeAxis'
    if (
      point.x >= geometry.plotX &&
      point.x < geometry.plotX + geometry.plotWidth &&
      point.y >= 0 &&
      point.y < geometry.plotTotalHeight
    )
      return 'plot'
    return null
  }

  const beginTouchPress = (
    event: ReactPointerEvent<HTMLCanvasElement>,
    point: TouchPoint,
    zone: TouchZone,
  ) => {
    const gesture: TouchPressGesture = {
      pointerId: event.pointerId,
      zone,
      start: { ...point, time: Date.now() },
      current: point,
      clientX: event.clientX,
      clientY: event.clientY,
      timer: 0,
      triggered: false,
    }
    gesture.timer = window.setTimeout(() => {
      if (touchPressRef.current !== gesture) return
      if (
        !isLongPress(
          gesture.start,
          gesture.current,
          Date.now() - gesture.start.time,
        )
      ) {
        touchPressRef.current = null
        return
      }
      gesture.triggered = true
      touchSequenceConsumedRef.current = true
      stateRef.current.dragClientX = null
      stateRef.current.axisDrag = null
      drawingDragRef.current = null
      rectangleGestureRef.current = null
      if (zone === 'plot') {
        touchTrackingRef.current = true
        setTouchTracking(true)
        stateRef.current.crosshair = {
          x: gesture.current.x,
          y: gesture.current.y,
        }
        setActiveRange(null)
      } else if (zone === 'priceAxis') {
        setAxisMenu({ x: gesture.clientX, y: gesture.clientY })
      } else {
        setTimeAxisMenu({ x: gesture.clientX, y: gesture.clientY })
      }
      schedule()
    }, LONG_PRESS_DELAY_MS)
    touchPressRef.current = gesture
  }

  const runTouchNavigation = (
    action: 'zoomIn' | 'zoomOut' | 'scrollLeft' | 'scrollRight',
  ) => {
    const state = stateRef.current
    if (!state.viewport || !state.size) return
    const geometry = computeGeometry(
      state.size.width,
      state.size.height,
      priceRef.current.side,
      separateIndicatorCountRef.current,
      marksRef.current.timescaleMarks.length,
    )
    const bounds = createViewportBounds(
      geometry.plotWidth,
      barsRef.current.length,
    )
    if (action === 'zoomIn' || action === 'zoomOut') {
      const factor = action === 'zoomIn' ? ZOOM_FACTOR : 1 / ZOOM_FACTOR
      state.viewport = zoomViewport(
        state.viewport,
        geometry.plotWidth / 2,
        factor,
        bounds,
      )
    } else {
      const delta = geometry.plotWidth * 0.4
      state.viewport = clampViewport(
        panViewport(state.viewport, action === 'scrollLeft' ? delta : -delta),
        bounds,
      )
    }
    setActiveRange(null)
    browseHistory(state.viewport, geometry.plotWidth)
    schedule()
  }

  const drawingAnchorAt = (
    x: number,
    y: number,
    magnetMode = drawingStateRef.current.magnetMode,
  ): DrawingAnchor | null => {
    const state = stateRef.current
    const scene = drawingSceneRef.current
    if (!state.viewport || !scene) return null
    return pointerToDrawingAnchor(
      x,
      y,
      barsRef.current,
      state.viewport,
      scene.geometry,
      scene.scale,
      magnetMode,
    )
  }

  const dragSelectedDrawing = (pointer: DrawingAnchor) => {
    const drag = drawingDragRef.current
    const current = drawingStateRef.current
    if (!drag || current.lockAll) return
    const selected = current.objects.find((item) => item.id === drag.objectId)
    if (!selected || selected.locked) return
    if (
      pointer.time === drag.pointer.time &&
      pointer.price === drag.pointer.price
    )
      return
    const deltaTime = drag.verticalOnly ? 0 : pointer.time - drag.pointer.time
    const deltaPrice =
      selected.type === 'verticalLine' ? 0 : pointer.price - drag.pointer.price
    const anchoredVwapPointer =
      selected.type === 'anchoredVwap'
        ? snapAnchoredVwapAnchor(barsRef.current, pointer.time)
        : null
    if (selected.type === 'anchoredVwap' && !anchoredVwapPointer) return
    updateDrawingState(
      (previous) => ({
        ...previous,
        objects: previous.objects.map((item) => {
          if (item.id !== drag.objectId) return item
          const anchors = item.anchors.map((anchor, index) => {
            if (drag.anchorIndex !== null && drag.anchorIndex !== index)
              return anchor
            return drag.anchorIndex === null
              ? item.type === 'anchoredVwap'
                ? (snapAnchoredVwapAnchor(
                    barsRef.current,
                    anchor.time + deltaTime,
                  )?.anchor ?? anchor)
                : {
                    time: anchor.time + deltaTime,
                    price: anchor.price + deltaPrice,
                  }
              : item.type === 'anchoredVwap'
                ? anchoredVwapPointer!.anchor
                : item.type === 'verticalLine'
                  ? { time: pointer.time, price: anchor.price }
                  : pointer
          })
          return { ...item, anchors }
        }),
      }),
      !drag.historyRecorded,
    )
    drag.historyRecorded = true
    drag.pointer = pointer
    drag.anchors = selected.anchors
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    barClickCandidateRef.current = null
    if (event.button !== 0) return
    if (typeof event.currentTarget.setPointerCapture === 'function') {
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // jsdom and disabled pointer capture both throw; dragging still works.
      }
    }
    const rect = event.currentTarget.getBoundingClientRect()
    if (event.pointerType === 'touch') {
      if (pinchMetricsRef.current) return
      const touchPoint = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      }
      touchPointersRef.current.set(event.pointerId, touchPoint)
      if (touchPointersRef.current.size >= 2) {
        if (touchPressRef.current)
          window.clearTimeout(touchPressRef.current.timer)
        touchPressRef.current = null
        touchTrackingTapRef.current = null
        pendingTouchDrawingTapRef.current = null
        lastTouchDrawingTapRef.current = null
        touchTrackingRef.current = false
        setTouchTracking(false)
        setAxisMenu(null)
        setTimeAxisMenu(null)
        const points = [...touchPointersRef.current.entries()].slice(0, 2)
        const geometry = drawingSceneRef.current?.geometry
        const inPlot = (point: TouchPoint) =>
          !!geometry &&
          point.x >= geometry.plotX &&
          point.x < geometry.plotX + geometry.plotWidth &&
          point.y >= 0 &&
          point.y < geometry.plotTotalHeight
        const metrics =
          points.length === 2 && inPlot(points[0]![1]) && inPlot(points[1]![1])
            ? measurePinch(points[0]![1], points[1]![1])
            : null
        touchSequenceConsumedRef.current = true
        stateRef.current.dragClientX = null
        stateRef.current.axisDrag = null
        stateRef.current.crosshair = null
        drawingDragRef.current = null
        drawingPreviewRef.current = null
        brushDrawingRef.current = null
        if (measurementRef.current?.dragging) measurementRef.current = null
        rectangleGestureRef.current = null
        if (metrics) {
          pinchMetricsRef.current = metrics
          pinchPointerIdsRef.current = [points[0]![0], points[1]![0]]
        }
        schedule()
        return
      }
      if (touchSequenceConsumedRef.current) return
      const zone = touchZoneAt(event, touchPoint)
      if (zone !== 'plot') {
        pendingTouchDrawingTapRef.current = null
        lastTouchDrawingTapRef.current = null
      }
      if (touchTrackingRef.current && zone === 'plot') {
        touchTrackingTapRef.current = {
          pointerId: event.pointerId,
          origin: touchPoint,
          moved: false,
        }
        touchSequenceConsumedRef.current = true
        stateRef.current.dragClientX = null
        stateRef.current.axisDrag = null
        return
      }
      if (
        zone &&
        (zone !== 'plot' || drawingStateRef.current.tool === 'cursor')
      )
        beginTouchPress(event, touchPoint, zone)
      if (zone === 'timeAxis') return
    }
    if (onAxis(event)) {
      if (drawingStateRef.current.tool !== 'cursor') return
      if (rangeRef.current)
        stateRef.current.axisDrag = {
          startY: event.clientY,
          range: rangeRef.current,
        }
      return
    }
    barClickCandidateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      eligible:
        drawingStateRef.current.tool === 'cursor' && !activeReplaySelecting,
    }
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    if (activeReplaySelecting) {
      const state = stateRef.current
      const geometry = drawingSceneRef.current?.geometry
      const currentBars = barsRef.current
      if (
        geometry &&
        currentBars.length >= 2 &&
        x >= geometry.plotX &&
        x < geometry.plotX + geometry.plotWidth &&
        y >= 0 &&
        y < geometry.plotTotalHeight
      ) {
        const viewport =
          state.viewport ??
          fitLastBars(
            effectiveDefaultVisibleBars,
            createViewportBounds(geometry.plotWidth, currentBars.length),
          )
        state.viewport = viewport
        const index = Math.round(
          indexAtX(
            x - geometry.plotX,
            currentBars.length - 1,
            viewport,
            geometry.plotWidth,
          ),
        )
        event.preventDefault()
        beginReplayAt(index)
        return
      }
    }
    const drawing = drawingStateRef.current
    drawingDragRef.current = null
    if (drawing.tool !== 'cursor') {
      const anchor = drawingAnchorAt(
        x,
        y,
        drawing.tool !== 'zoomIn' ? drawing.magnetMode : 'off',
      )
      if (!anchor) return
      stateRef.current.dragClientX = null
      stateRef.current.crosshair = { x, y }
      if (drawing.tool === 'brush' || drawing.tool === 'highlighter') {
        brushDrawingRef.current = {
          tool: drawing.tool,
          pointerId: event.pointerId,
          anchors: [anchor],
          points: [{ x, y }],
        }
        drawingPreviewRef.current = { type: drawing.tool, anchors: [anchor] }
        rectangleGestureRef.current = null
        event.preventDefault()
        schedule()
      } else if (drawing.tool === 'measure') {
        const info = feedData.info
        const tickSize =
          info && info.priceScale > 0 && info.minMove > 0
            ? info.minMove / info.priceScale
            : null
        drawingPreviewRef.current = null
        rectangleGestureRef.current = null
        measurementRef.current = {
          start: anchor,
          end: anchor,
          dragging: true,
          tickSize,
        }
        schedule()
      } else if (drawing.tool === 'text') {
        drawingPreviewRef.current = null
        rectangleGestureRef.current = null
        setPendingTextAnchor(anchor)
        setPendingCalloutAnchors(null)
        setPendingPriceNoteAnchors(null)
        setActiveDialog('textAnnotation')
        schedule()
      } else if (drawing.tool === 'callout') {
        const preview = drawingPreviewRef.current
        if (preview?.type === 'callout' && preview.anchors.length > 0) {
          setPendingTextAnchor(null)
          setPendingCalloutAnchors([preview.anchors[0]!, anchor])
          drawingPreviewRef.current = {
            type: 'callout',
            anchors: [preview.anchors[0]!, anchor],
          }
          setActiveDialog('textAnnotation')
        } else {
          setPendingCalloutAnchors(null)
          drawingPreviewRef.current = { type: 'callout', anchors: [anchor] }
        }
        rectangleGestureRef.current = null
        schedule()
      } else if (drawing.tool === 'priceNote') {
        const preview = drawingPreviewRef.current
        if (preview?.type === 'priceNote' && preview.anchors.length > 0) {
          setPendingTextAnchor(null)
          setPendingCalloutAnchors(null)
          setPendingPriceNoteAnchors([preview.anchors[0]!, anchor])
          drawingPreviewRef.current = {
            type: 'priceNote',
            anchors: [preview.anchors[0]!, anchor],
          }
          setActiveDialog('textAnnotation')
        } else {
          setPendingCalloutAnchors(null)
          setPendingPriceNoteAnchors(null)
          drawingPreviewRef.current = { type: 'priceNote', anchors: [anchor] }
        }
        rectangleGestureRef.current = null
        schedule()
      } else if (drawing.tool === 'arrowLine') {
        if (drawingPreviewRef.current?.type === 'arrowLine') {
          commitDrawing('arrowLine', [
            drawingPreviewRef.current.anchors[0]!,
            anchor,
          ])
        } else {
          drawingPreviewRef.current = { type: 'arrowLine', anchors: [anchor] }
          schedule()
        }
      } else if (drawing.tool === 'polyline') {
        const session = polylineDrawingRef.current
        const lastAnchor = session?.at(-1)
        const scene = drawingSceneRef.current
        const viewport = stateRef.current.viewport ?? scene?.viewport
        const lastPoint =
          scene && lastAnchor && viewport
            ? drawingAnchorToPoint(
                lastAnchor,
                barsRef.current,
                viewport,
                scene.geometry,
                scene.scale,
              )
            : null
        const touchDoubleTap =
          event.pointerType === 'touch' &&
          !!session &&
          session.length >= 2 &&
          !!lastPolylineTouchTapRef.current &&
          isDoubleTap(lastPolylineTouchTapRef.current, {
            x,
            y,
            time: event.timeStamp,
          }) &&
          Math.hypot(
            x - lastPolylineTouchTapRef.current.x,
            y - lastPolylineTouchTapRef.current.y,
          ) <= 2
        if (touchDoubleTap) {
          finishPolyline()
          event.preventDefault()
          return
        }
        if (session) {
          if (!lastPoint || Math.hypot(x - lastPoint.x, y - lastPoint.y) >= 2)
            session.push(anchor)
        } else {
          polylineDrawingRef.current = [anchor]
        }
        if (event.pointerType === 'touch')
          pendingPolylineTouchTapRef.current = {
            pointerId: event.pointerId,
            origin: { x, y },
            moved: false,
          }
        drawingPreviewRef.current = {
          type: 'polyline',
          anchors: [...(polylineDrawingRef.current ?? [])],
        }
        rectangleGestureRef.current = null
        event.preventDefault()
        schedule()
      } else if (drawing.tool === 'priceLabel') {
        commitDrawing('priceLabel', [anchor])
      } else if (isIconMarkerType(drawing.tool)) {
        commitDrawing(drawing.tool, [anchor])
      } else if (drawing.tool === 'zoomIn') {
        drawingPreviewRef.current = {
          type: 'rectangle',
          anchors: [anchor],
          snapped: false,
        }
        rectangleGestureRef.current = { startX: x, startY: y, moved: false }
        schedule()
      } else if (drawing.tool === 'horizontalLine') {
        commitDrawing('horizontalLine', [anchor])
      } else if (drawing.tool === 'horizontalRay') {
        commitDrawing('horizontalRay', [anchor])
      } else if (drawing.tool === 'verticalLine') {
        commitDrawing('verticalLine', [anchor])
      } else if (drawing.tool === 'crossLine') {
        commitDrawing('crossLine', [anchor])
      } else if (drawing.tool === 'anchoredVwap') {
        const snapped = snapAnchoredVwapAnchor(barsRef.current, anchor.time)
        if (snapped) commitDrawing('anchoredVwap', [snapped.anchor])
      } else if (isMultiAnchorDrawingType(drawing.tool)) {
        const session = multiAnchorDrawingRef.current
        if (
          !session ||
          session.type !== drawing.tool ||
          drawingPreviewRef.current?.type !== drawing.tool
        ) {
          multiAnchorDrawingRef.current = {
            type: drawing.tool,
            anchors: [anchor],
          }
          drawingPreviewRef.current = {
            type: drawing.tool,
            anchors: [anchor],
          }
          schedule()
        } else {
          const anchors = [...session.anchors, anchor]
          if (
            drawing.tool === 'fixedRangeVolumeProfile' &&
            anchors[0]?.time === anchor.time
          ) {
            multiAnchorDrawingRef.current = null
            drawingPreviewRef.current = null
            schedule()
          } else if (anchors.length < multiAnchorCount(drawing.tool)) {
            multiAnchorDrawingRef.current = {
              type: drawing.tool,
              anchors,
            }
            drawingPreviewRef.current = {
              type: drawing.tool,
              anchors,
            }
            schedule()
          } else {
            multiAnchorDrawingRef.current = null
            commitDrawing(drawing.tool, anchors)
          }
        }
      } else if (
        drawing.tool === 'datePriceRange' &&
        drawingPreviewRef.current?.type === 'datePriceRange'
      ) {
        commitDrawing('datePriceRange', [
          drawingPreviewRef.current.anchors[0]!,
          anchor,
        ])
      } else if (
        drawingPreviewRef.current?.type === drawing.tool &&
        drawingPreviewRef.current.anchors.length > 0
      ) {
        commitDrawing(drawing.tool, [
          drawingPreviewRef.current.anchors[0]!,
          anchor,
        ])
      } else {
        const scene = drawingSceneRef.current
        drawingPreviewRef.current = {
          type: drawing.tool,
          anchors: [anchor],
          snapped:
            drawing.magnetMode !== 'off' &&
            scene !== null &&
            Math.abs(scene.scale.toY(anchor.price) - y) > 0.5,
        }
        if (
          drawing.tool === 'rectangle' ||
          drawing.tool === 'ellipse' ||
          drawing.tool === 'priceRange' ||
          drawing.tool === 'datePriceRange' ||
          isPositionDrawingType(drawing.tool)
        )
          rectangleGestureRef.current = { startX: x, startY: y, moved: false }
        schedule()
      }
      return
    }
    const scene = drawingSceneRef.current
    const pointer = drawingAnchorAt(x, y)
    const hit =
      scene &&
      hitTestDrawing(
        x,
        y,
        drawing.objects,
        barsRef.current,
        stateRef.current.viewport ?? scene.viewport,
        scene.geometry,
        scene.scale,
        8,
        drawing.hideAll,
        (price) =>
          formatPrimaryPriceLabel(
            scene.scale,
            scene.step,
            price,
            scene.pricePrecision,
            scene.symbolPricePrecision,
          ),
      )
    if (hit) {
      barClickCandidateRef.current = null
      const object = drawing.objects.find((item) => item.id === hit.objectId)
      let verticalOnly = false
      if (event.pointerType === 'touch') {
        if (touchPressRef.current?.pointerId === event.pointerId) {
          window.clearTimeout(touchPressRef.current.timer)
          touchPressRef.current = null
        }
        const lastTap = lastTouchDrawingTapRef.current
        const touchSample = { x, y, time: event.timeStamp }
        verticalOnly =
          !!object &&
          hit.anchorIndex === null &&
          !object.locked &&
          !drawing.lockAll &&
          lastTap?.objectId === object.id &&
          isDoubleTap(lastTap.sample, touchSample)
        if (
          object &&
          !object.locked &&
          !drawing.lockAll &&
          hit.anchorIndex === null
        ) {
          pendingTouchDrawingTapRef.current = {
            pointerId: event.pointerId,
            objectId: object.id,
            origin: { x, y },
            moved: false,
            verticalOnly,
          }
          if (verticalOnly) lastTouchDrawingTapRef.current = null
        } else {
          pendingTouchDrawingTapRef.current = null
          lastTouchDrawingTapRef.current = null
        }
      }
      updateDrawingState((previous) => ({
        ...previous,
        selectedId: hit.objectId,
      }))
      const dragPointer =
        hit.anchorIndex === null ? drawingAnchorAt(x, y, 'off') : pointer
      if (object && dragPointer && !object.locked && !drawing.lockAll)
        drawingDragRef.current = {
          objectId: object.id,
          anchorIndex: hit.anchorIndex,
          pointer: dragPointer,
          anchors: object.anchors,
          verticalOnly,
          historyRecorded: false,
        }
      stateRef.current.dragClientX = null
      return
    }
    if (event.pointerType === 'touch') {
      pendingTouchDrawingTapRef.current = null
      lastTouchDrawingTapRef.current = null
    }
    updateDrawingState((previous) => ({ ...previous, selectedId: null }))
    stateRef.current.dragClientX = event.clientX
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const state = stateRef.current
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const pendingPolylineTap = pendingPolylineTouchTapRef.current
    if (
      pendingPolylineTap &&
      pendingPolylineTap.pointerId === event.pointerId &&
      Math.hypot(
        x - pendingPolylineTap.origin.x,
        y - pendingPolylineTap.origin.y,
      ) > LONG_PRESS_MOVE_TOLERANCE
    )
      pendingPolylineTap.moved = true
    const clickCandidate = barClickCandidateRef.current
    if (
      clickCandidate &&
      clickCandidate.pointerId === event.pointerId &&
      Math.hypot(
        event.clientX - clickCandidate.startX,
        event.clientY - clickCandidate.startY,
      ) > 2
    )
      clickCandidate.moved = true
    if (gridPanelContext?.syncCrosshair) {
      let time: number | null = null
      const drawing = drawingStateRef.current
      if (
        event.pointerType !== 'touch' &&
        drawing.tool === 'cursor' &&
        !replayContextActive &&
        !replaySelecting &&
        !state.axisDrag &&
        state.dragClientX === null &&
        !drawingDragRef.current &&
        !rectangleGestureRef.current &&
        !drawingPreviewRef.current &&
        !measurementRef.current?.dragging &&
        state.viewport &&
        state.size
      ) {
        const geometry = computeGeometry(
          state.size.width,
          state.size.height,
          priceRef.current.side,
          separateIndicatorCountRef.current,
          marksRef.current.timescaleMarks.length,
        )
        if (
          x >= geometry.plotX &&
          x < geometry.plotX + geometry.plotWidth &&
          y >= 0 &&
          y < geometry.plotTotalHeight
        ) {
          const bars = barsRef.current
          if (bars.length > 0) {
            const index = Math.max(
              0,
              Math.min(
                bars.length - 1,
                Math.round(
                  indexAtX(
                    x - geometry.plotX,
                    bars.length - 1,
                    state.viewport,
                    geometry.plotWidth,
                  ),
                ),
              ),
            )
            time = bars[index]?.time ?? null
          }
        }
      }
      gridPanelContext.publishCrosshairTime(time)
    }
    if (event.pointerType === 'touch') {
      if (touchPointersRef.current.has(event.pointerId))
        touchPointersRef.current.set(event.pointerId, { x, y })
      const pendingDrawingTap = pendingTouchDrawingTapRef.current
      if (
        pendingDrawingTap?.pointerId === event.pointerId &&
        Math.hypot(
          x - pendingDrawingTap.origin.x,
          y - pendingDrawingTap.origin.y,
        ) > DOUBLE_TAP_DISTANCE_TOLERANCE
      )
        pendingDrawingTap.moved = true
      const pinchIds = pinchPointerIdsRef.current
      if (pinchMetricsRef.current && pinchIds) {
        if (!pinchIds.includes(event.pointerId)) return
        const first = touchPointersRef.current.get(pinchIds[0])
        const second = touchPointersRef.current.get(pinchIds[1])
        const current = first && second ? measurePinch(first, second) : null
        if (current) {
          const update = getPinchUpdate(pinchMetricsRef.current, current)
          pinchMetricsRef.current = current
          if (update && state.viewport && state.size) {
            const geometry = computeGeometry(
              state.size.width,
              state.size.height,
              priceRef.current.side,
              separateIndicatorCountRef.current,
              marksRef.current.timescaleMarks.length,
            )
            const bounds = createViewportBounds(
              geometry.plotWidth,
              barsRef.current.length,
            )
            state.viewport = zoomViewport(
              panViewport(state.viewport, update.panDeltaX),
              update.anchorX - geometry.plotX,
              update.scaleFactor,
              bounds,
            )
            if (
              update.panDeltaX !== 0 ||
              Math.abs(update.scaleFactor - 1) > Number.EPSILON
            ) {
              setActiveRange(null)
              browseHistory(state.viewport, geometry.plotWidth)
            }
          }
        }
        state.crosshair = null
        schedule()
        return
      }
      const trackingTap = touchTrackingTapRef.current
      if (trackingTap?.pointerId === event.pointerId) {
        if (
          Math.hypot(x - trackingTap.origin.x, y - trackingTap.origin.y) >
          LONG_PRESS_MOVE_TOLERANCE
        )
          trackingTap.moved = true
        state.crosshair = { x, y }
        schedule()
        return
      }
      const press = touchPressRef.current
      if (press?.pointerId === event.pointerId) {
        press.current = { x, y }
        press.clientX = event.clientX
        press.clientY = event.clientY
        if (
          !press.triggered &&
          Math.hypot(x - press.start.x, y - press.start.y) >
            LONG_PRESS_MOVE_TOLERANCE
        ) {
          window.clearTimeout(press.timer)
          touchPressRef.current = null
        } else if (press.triggered) {
          if (press.zone === 'plot' && touchTrackingRef.current)
            state.crosshair = { x, y }
          schedule()
          return
        } else {
          return
        }
      }
      if (touchTrackingRef.current) {
        state.crosshair = { x, y }
        schedule()
        return
      }
      if (touchSequenceConsumedRef.current) return
    }
    const drawing = drawingStateRef.current
    const axis =
      !!state.axisDrag ||
      (drawing.tool === 'cursor' &&
        !drawingDragRef.current &&
        !rectangleGestureRef.current &&
        state.dragClientX === null &&
        onAxis(event))
    event.currentTarget.style.cursor = axis
      ? 'ns-resize'
      : drawing.tool === 'cursor'
        ? 'crosshair'
        : 'crosshair'
    if (axis) {
      if (state.axisDrag && state.size) {
        const geometry = computeGeometry(
          state.size.width,
          state.size.height,
          priceRef.current.side,
          separateIndicatorCountRef.current,
          marksRef.current.timescaleMarks.length,
        )
        const manualRange = dragPriceRange(
          state.axisDrag.range,
          priceScale.mode,
          event.clientY - state.axisDrag.startY,
          geometry.plotHeight,
        )
        setPriceScale((prev) => ({ ...prev, manualRange }))
        if (gridPanelContext?.syncPriceScale)
          gridPanelContext.publishPriceRange(manualRange)
      }
      state.crosshair = null
      schedule()
      return
    }
    if (drawingDragRef.current) {
      const pointer = drawingAnchorAt(
        x,
        y,
        drawingDragRef.current.anchorIndex === null
          ? 'off'
          : drawing.magnetMode,
      )
      if (pointer) dragSelectedDrawing(pointer)
      state.crosshair = { x, y }
      schedule()
      return
    }
    const measurement = measurementRef.current
    if (drawing.tool === 'measure' && measurement?.dragging) {
      const anchor = drawingAnchorAt(x, y)
      if (anchor) measurementRef.current = { ...measurement, end: anchor }
      state.crosshair = { x, y }
      schedule()
      return
    }
    const brushSession = brushDrawingRef.current
    if (
      (drawing.tool === 'brush' || drawing.tool === 'highlighter') &&
      drawing.tool === brushSession?.tool &&
      brushSession?.pointerId === event.pointerId
    ) {
      const anchor = drawingAnchorAt(x, y, drawing.magnetMode)
      const lastPoint = brushSession.points.at(-1)
      if (anchor && lastPoint && shouldAppendBrushPoint(lastPoint, { x, y })) {
        brushSession.anchors.push(anchor)
        brushSession.points.push({ x, y })
        drawingPreviewRef.current = {
          type: brushSession.tool,
          anchors: [...brushSession.anchors],
        }
      }
      state.crosshair = { x, y }
      schedule()
      return
    }
    const polylineSession = polylineDrawingRef.current
    if (drawing.tool === 'polyline' && polylineSession) {
      const anchor = drawingAnchorAt(x, y, drawing.magnetMode)
      const lastAnchor = polylineSession.at(-1)
      const scene = drawingSceneRef.current
      const viewport = stateRef.current.viewport ?? scene?.viewport
      const lastPoint =
        scene && lastAnchor && viewport
          ? drawingAnchorToPoint(
              lastAnchor,
              barsRef.current,
              viewport,
              scene.geometry,
              scene.scale,
            )
          : null
      const anchors = [...polylineSession]
      if (
        anchor &&
        lastPoint &&
        Math.hypot(x - lastPoint.x, y - lastPoint.y) >= 2
      )
        anchors.push(anchor)
      drawingPreviewRef.current = { type: 'polyline', anchors }
      state.crosshair = { x, y }
      schedule()
      return
    }
    if (drawing.tool !== 'cursor' && drawingPreviewRef.current) {
      const anchor = drawingAnchorAt(
        x,
        y,
        drawing.tool !== 'zoomIn' ? drawing.magnetMode : 'off',
      )
      if (anchor) {
        const preview = drawingPreviewRef.current
        if (
          preview.type === 'rectangle' ||
          preview.type === 'ellipse' ||
          preview.type === 'priceRange' ||
          preview.type === 'datePriceRange' ||
          isPositionDrawingType(preview.type)
        ) {
          const gesture = rectangleGestureRef.current
          if (gesture && Math.hypot(x - gesture.startX, y - gesture.startY) > 2)
            gesture.moved = true
        }
        const multiAnchorSession = multiAnchorDrawingRef.current
        const anchors = isMultiAnchorDrawingType(preview.type)
          ? [
              ...(multiAnchorSession?.type === preview.type
                ? multiAnchorSession.anchors
                : preview.anchors),
              anchor,
            ]
          : [preview.anchors[0]!, anchor]
        drawingPreviewRef.current = {
          type: preview.type,
          anchors,
          snapped:
            drawing.tool !== 'zoomIn' &&
            drawing.magnetMode !== 'off' &&
            Math.abs(drawingSceneRef.current!.scale.toY(anchor.price) - y) >
              0.5,
        }
      }
      state.crosshair = { x, y }
      schedule()
      return
    }
    if (state.dragClientX !== null && state.viewport && state.size) {
      const geometry = computeGeometry(
        state.size.width,
        state.size.height,
        priceRef.current.side,
        separateIndicatorCountRef.current,
        marksRef.current.timescaleMarks.length,
      )
      const bounds = createViewportBounds(
        geometry.plotWidth,
        barsRef.current.length,
      )
      const dx = event.clientX - state.dragClientX
      state.viewport = clampViewport(panViewport(state.viewport, dx), bounds)
      if (dx !== 0) {
        browseHistory(state.viewport, geometry.plotWidth)
        if (
          event.pointerType !== 'touch' &&
          drawing.tool === 'cursor' &&
          gridPanelContext?.syncTimeScale
        ) {
          const range = getVisibleTimeRange(
            barsRef.current,
            state.viewport,
            geometry.plotWidth,
          )
          if (range) gridPanelContext.publishTimeRange(range)
        }
      }
    }
    state.dragClientX = state.dragClientX !== null ? event.clientX : null
    state.crosshair = { x, y }
    schedule()
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const releaseCapture = (pointerId: number) => {
      if (typeof event.currentTarget.releasePointerCapture !== 'function')
        return
      try {
        event.currentTarget.releasePointerCapture(pointerId)
      } catch {
        // Nothing to release after the pointer ends.
      }
    }
    const isTouch = event.pointerType === 'touch'
    const clickCandidate = barClickCandidateRef.current
    if (
      clickCandidate &&
      clickCandidate.pointerId === event.pointerId &&
      Math.hypot(
        event.clientX - clickCandidate.startX,
        event.clientY - clickCandidate.startY,
      ) > 2
    )
      clickCandidate.moved = true
    const trackingTap = touchTrackingTapRef.current
    if (isTouch && trackingTap?.pointerId === event.pointerId) {
      barClickCandidateRef.current = null
      touchTrackingTapRef.current = null
      touchPointersRef.current.delete(event.pointerId)
      touchSequenceConsumedRef.current = touchPointersRef.current.size > 0
      stateRef.current.dragClientX = null
      stateRef.current.axisDrag = null
      if (!trackingTap.moved) {
        touchTrackingRef.current = false
        setTouchTracking(false)
        stateRef.current.crosshair = null
      }
      releaseCapture(event.pointerId)
      schedule()
      return
    }
    const touchPress = touchPressRef.current
    const pendingPolylineTap = pendingPolylineTouchTapRef.current
    if (
      isTouch &&
      pendingPolylineTap &&
      pendingPolylineTap.pointerId === event.pointerId
    ) {
      pendingPolylineTouchTapRef.current = null
      if (
        !pendingPolylineTap.moved &&
        !touchPress?.triggered &&
        drawingStateRef.current.tool === 'polyline' &&
        polylineDrawingRef.current
      ) {
        lastPolylineTouchTapRef.current = {
          x: pendingPolylineTap.origin.x,
          y: pendingPolylineTap.origin.y,
          time: event.timeStamp,
        }
      } else {
        lastPolylineTouchTapRef.current = null
      }
    }
    const pendingDrawingTap = pendingTouchDrawingTapRef.current
    if (isTouch && pendingDrawingTap?.pointerId === event.pointerId) {
      pendingTouchDrawingTapRef.current = null
      if (!pendingDrawingTap.moved && !pendingDrawingTap.verticalOnly) {
        lastTouchDrawingTapRef.current = {
          objectId: pendingDrawingTap.objectId,
          sample: { ...pendingDrawingTap.origin, time: event.timeStamp },
        }
      } else {
        lastTouchDrawingTapRef.current = null
      }
    }
    if (isTouch && touchPress?.pointerId === event.pointerId) {
      window.clearTimeout(touchPress.timer)
      touchPressRef.current = null
      touchPointersRef.current.delete(event.pointerId)
      if (touchPress.triggered) {
        barClickCandidateRef.current = null
        if (touchPointersRef.current.size === 0)
          touchSequenceConsumedRef.current = false
        stateRef.current.dragClientX = null
        stateRef.current.axisDrag = null
        releaseCapture(event.pointerId)
        schedule()
        return
      }
      if (touchPress.zone === 'timeAxis') setTouchNavigationOpen(true)
    }
    if (isTouch) touchPointersRef.current.delete(event.pointerId)
    if (isTouch && pinchMetricsRef.current) {
      if (pinchPointerIdsRef.current?.includes(event.pointerId)) {
        barClickCandidateRef.current = null
        pinchMetricsRef.current = null
        pinchPointerIdsRef.current = null
        touchSequenceConsumedRef.current = touchPointersRef.current.size > 0
        stateRef.current.dragClientX = null
        stateRef.current.axisDrag = null
        stateRef.current.crosshair = null
        drawingDragRef.current = null
        rectangleGestureRef.current = null
        drawingPreviewRef.current = null
        schedule()
      }
      if (touchPointersRef.current.size === 0)
        touchSequenceConsumedRef.current = false
      releaseCapture(event.pointerId)
      return
    }
    if (isTouch && touchSequenceConsumedRef.current) {
      barClickCandidateRef.current = null
      if (touchPointersRef.current.size === 0)
        touchSequenceConsumedRef.current = false
      releaseCapture(event.pointerId)
      return
    }
    releaseCapture(event.pointerId)
    stateRef.current.dragClientX = null
    stateRef.current.axisDrag = null
    drawingDragRef.current = null
    const measurement = measurementRef.current
    if (measurement?.dragging) {
      const rect = event.currentTarget.getBoundingClientRect()
      const anchor = drawingAnchorAt(
        event.clientX - rect.left,
        event.clientY - rect.top,
      )
      measurementRef.current = {
        ...measurement,
        end: anchor ?? measurement.end,
        dragging: false,
      }
      stateRef.current.crosshair = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      }
      schedule()
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const brushSession = brushDrawingRef.current
    if (
      (drawingStateRef.current.tool === 'brush' ||
        drawingStateRef.current.tool === 'highlighter') &&
      drawingStateRef.current.tool === brushSession?.tool &&
      brushSession?.pointerId === event.pointerId
    ) {
      const anchor = drawingAnchorAt(x, y, drawingStateRef.current.magnetMode)
      const lastPoint = brushSession.points.at(-1)
      if (anchor && lastPoint && shouldAppendBrushPoint(lastPoint, { x, y })) {
        brushSession.anchors.push(anchor)
        brushSession.points.push({ x, y })
      }
      brushDrawingRef.current = null
      if (isBrushStrokeValid(brushSession.points))
        commitDrawing(brushSession.tool, brushSession.anchors)
      else {
        drawingPreviewRef.current = null
        schedule()
      }
      stateRef.current.crosshair = { x, y }
      schedule()
      return
    }
    if (drawingStateRef.current.tool === 'zoomIn') {
      const gesture = rectangleGestureRef.current
      const preview = drawingPreviewRef.current
      const start = preview?.type === 'rectangle' ? preview.anchors[0] : null
      const end = drawingAnchorAt(x, y, 'off') ?? preview?.anchors.at(-1)
      const scene = drawingSceneRef.current
      if (
        gesture?.moved &&
        Math.abs(x - gesture.startX) >= 8 &&
        Math.abs(y - gesture.startY) >= 8 &&
        start &&
        end &&
        scene
      ) {
        const selection = zoomSelectionResult(
          barsRef.current,
          [start, end],
          createViewportBounds(
            scene.geometry.plotWidth,
            barsRef.current.length,
          ),
        )
        if (selection) {
          stateRef.current.viewport = selection.viewport
          setPriceScale((previous) => ({
            ...previous,
            manualRange: selection.priceRange,
          }))
          browseHistory(selection.viewport, scene.geometry.plotWidth)
        }
      }
      drawingPreviewRef.current = null
      rectangleGestureRef.current = null
      stateRef.current.crosshair = { x, y }
      schedule()
      return
    }
    const gesture = rectangleGestureRef.current
    const preview = drawingPreviewRef.current
    if (
      preview?.type === 'rectangle' &&
      gesture?.moved &&
      preview.anchors.length > 1
    ) {
      commitDrawing('rectangle', preview.anchors)
    } else if (
      preview?.type === 'ellipse' &&
      gesture?.moved &&
      preview.anchors.length > 1 &&
      Math.abs(x - gesture.startX) > 0 &&
      Math.abs(y - gesture.startY) > 0
    ) {
      commitDrawing('ellipse', preview.anchors)
    } else if (
      preview?.type === 'priceRange' &&
      gesture &&
      preview.anchors.length > 1 &&
      Math.abs(x - gesture.startX) >= 8 &&
      Math.abs(y - gesture.startY) >= 8
    ) {
      commitDrawing('priceRange', preview.anchors)
    } else if (
      preview?.type === 'datePriceRange' &&
      gesture &&
      preview.anchors.length > 1 &&
      Math.abs(x - gesture.startX) >= 8 &&
      Math.abs(y - gesture.startY) >= 8
    ) {
      commitDrawing('datePriceRange', preview.anchors)
    } else if (
      preview &&
      isPositionDrawingType(preview.type) &&
      gesture &&
      preview.anchors.length > 1
    ) {
      const entry = preview.anchors[0]!
      const stop = preview.anchors[1]!
      const largeEnough =
        Math.abs(x - gesture.startX) >= 8 && Math.abs(y - gesture.startY) >= 8
      const position = largeEnough
        ? calculatePositionMetrics(
            preview.type === 'longPosition' ? 'long' : 'short',
            entry.price,
            stop.price,
            drawingSceneRef.current?.scale.mode,
          )
        : null
      if (position) commitDrawing(preview.type, preview.anchors)
      else {
        drawingPreviewRef.current = null
        rectangleGestureRef.current = null
      }
    } else {
      if (
        preview?.type === 'ellipse' ||
        preview?.type === 'datePriceRange' ||
        (preview && isPositionDrawingType(preview.type))
      )
        drawingPreviewRef.current = null
      rectangleGestureRef.current = null
    }
    if (isTouch && touchPointersRef.current.size === 0)
      touchSequenceConsumedRef.current = false
  }

  const onPointerCancel = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    barClickCandidateRef.current = null
    const releaseCapture = (pointerId: number) => {
      if (typeof event.currentTarget.releasePointerCapture !== 'function')
        return
      try {
        event.currentTarget.releasePointerCapture(pointerId)
      } catch {
        // Nothing to release after a cancelled gesture.
      }
    }
    const isTouch = event.pointerType === 'touch'
    const touchPress = touchPressRef.current
    if (isTouch && touchPress?.pointerId === event.pointerId) {
      window.clearTimeout(touchPress.timer)
      touchPressRef.current = null
    }
    if (isTouch) {
      pendingTouchDrawingTapRef.current = null
      lastTouchDrawingTapRef.current = null
    }
    if (isTouch && touchTrackingTapRef.current?.pointerId === event.pointerId)
      touchTrackingTapRef.current = null
    if (isTouch) touchPointersRef.current.delete(event.pointerId)
    if (isTouch && pinchMetricsRef.current) {
      if (pinchPointerIdsRef.current?.includes(event.pointerId)) {
        for (const pointerId of touchPointersRef.current.keys())
          releaseCapture(pointerId)
        touchPointersRef.current.clear()
        pinchMetricsRef.current = null
        pinchPointerIdsRef.current = null
        touchSequenceConsumedRef.current = false
      } else {
        releaseCapture(event.pointerId)
        return
      }
    } else if (isTouch && touchSequenceConsumedRef.current) {
      if (touchPointersRef.current.size === 0)
        touchSequenceConsumedRef.current = false
      releaseCapture(event.pointerId)
      return
    }
    releaseCapture(event.pointerId)
    stateRef.current.dragClientX = null
    stateRef.current.axisDrag = null
    drawingDragRef.current = null
    rectangleGestureRef.current = null
    drawingPreviewRef.current = null
    brushDrawingRef.current = null
    if (measurementRef.current?.dragging) measurementRef.current = null
    if (isTouch && touchPointersRef.current.size === 0)
      touchSequenceConsumedRef.current = false
    schedule()
  }

  const onPointerLeave = () => {
    if (gridPanelContext?.syncCrosshair)
      gridPanelContext.publishCrosshairTime(null)
    if (touchTrackingRef.current) return
    stateRef.current.dragClientX = null
    stateRef.current.crosshair = null
    schedule()
  }

  const handleBarClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const candidate = barClickCandidateRef.current
    barClickCandidateRef.current = null
    if (
      !candidate?.eligible ||
      candidate.moved ||
      event.button !== 0 ||
      drawingStateRef.current.tool !== 'cursor' ||
      activeReplaySelecting ||
      activeDialog !== null ||
      onAxis(event)
    )
      return
    const scene = drawingSceneRef.current
    const bars = barsRef.current
    if (!scene || !bars.length || !replayBars.length) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const { geometry, viewport } = scene
    if (
      x < geometry.plotX ||
      x >= geometry.plotX + geometry.plotWidth ||
      y < 0 ||
      y >= geometry.plotTotalHeight
    )
      return
    const displayIndex = Math.max(
      0,
      Math.min(
        bars.length - 1,
        Math.round(
          indexAtX(
            x - geometry.plotX,
            bars.length - 1,
            viewport,
            geometry.plotWidth,
          ),
        ),
      ),
    )
    const displayBar = bars[displayIndex]
    if (!displayBar) return
    const bar = replayBars[sourceIndexAtOrBefore(replayBars, displayBar.time)]
    if (!bar) return
    const rawPrice = y < geometry.plotHeight ? scene.scale.fromY(y) : null
    onBarClick?.({
      time: bar.time,
      bar,
      price: rawPrice !== null && Number.isFinite(rawPrice) ? rawPrice : null,
    })
  }

  const createLocalPriceAlert = (
    price: number,
    direction: PriceAlertDirection,
  ) => {
    const latest = bars.at(-1)
    if (
      latest === undefined ||
      activeReplayIndex !== null ||
      activeReplaySelecting
    )
      return
    const alert = createPriceAlert(
      `price-alert-${++priceAlertIdRef.current}`,
      price,
      direction,
      latest.close,
    )
    if (!alert) return
    const next = [...priceAlertsRef.current, alert]
    priceAlertsRef.current = next
    setPriceAlerts(next)
    setPriceAlertAnnouncement('')
    setPendingPriceAlert(null)
    scheduleRef.current()
  }

  const removeLocalPriceAlert = (id: string) => {
    const next = priceAlertsRef.current.filter((alert) => alert.id !== id)
    priceAlertsRef.current = next
    setPriceAlerts(next)
    scheduleRef.current()
  }

  const onPlotKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (
      event.key === 'Enter' &&
      drawingStateRef.current.tool === 'polyline' &&
      polylineDrawingRef.current
    ) {
      finishPolyline()
      event.preventDefault()
      return
    }
    if (
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      drawingStateRef.current.tool === 'cursor' &&
      activeReplayIndex !== null &&
      activeDialog === null
    ) {
      event.preventDefault()
      setReplayPlaying(false)
      const direction = event.key === 'ArrowLeft' ? -1 : 1
      const nextIndex = Math.max(
        0,
        Math.min(bars.length - 1, activeReplayIndex + direction),
      )
      if (nextIndex !== activeReplayIndex) setReplayIndex(nextIndex)
      return
    }
    if (
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      activeReplaySelecting
    ) {
      event.preventDefault()
      return
    }
    if (
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      drawingStateRef.current.tool === 'cursor' &&
      activeReplayIndex === null &&
      !activeReplaySelecting &&
      activeDialog === null
    ) {
      const state = stateRef.current
      const bars = barsRef.current
      if (!state.size || !state.viewport || bars.length === 0) return
      const geometry = computeGeometry(
        state.size.width,
        state.size.height,
        priceRef.current.side,
        separateIndicatorCountRef.current,
        marksRef.current.timescaleMarks.length,
      )
      const visible = visibleIndexRange(
        bars.length,
        state.viewport,
        geometry.plotWidth,
      )
      if (visible.last < visible.first) return
      const hadCrosshair = state.crosshair !== null
      const rawIndex = hadCrosshair
        ? Math.round(
            indexAtX(
              state.crosshair!.x - geometry.plotX,
              bars.length - 1,
              state.viewport,
              geometry.plotWidth,
            ),
          )
        : visible.last
      const currentIndex = Math.max(
        visible.first,
        Math.min(visible.last, rawIndex),
      )
      const direction = event.key === 'ArrowLeft' ? -1 : 1
      const nextIndex = Math.max(
        visible.first,
        Math.min(visible.last, currentIndex + direction),
      )
      const nextX =
        geometry.plotX +
        barCentreX(
          nextIndex,
          bars.length - 1,
          state.viewport,
          geometry.plotWidth,
        )
      const nextY = state.crosshair?.y ?? geometry.plotHeight / 2
      event.preventDefault()
      if (
        hadCrosshair &&
        state.crosshair?.x === nextX &&
        state.crosshair.y === nextY
      )
        return
      state.crosshair = { x: nextX, y: nextY }
      if (gridPanelContext?.syncCrosshair)
        gridPanelContext.publishCrosshairTime(bars[nextIndex]?.time ?? null)
      schedule()
    } else if (event.key === 'Escape') {
      if (clearMeasurement()) {
        event.preventDefault()
      } else if (drawingStateRef.current.tool === 'zoomIn') {
        drawingPreviewRef.current = null
        rectangleGestureRef.current = null
        updateDrawingState((previous) => ({ ...previous, tool: 'cursor' }))
        schedule()
        event.preventDefault()
      } else if (drawingPreviewRef.current) {
        drawingPreviewRef.current = null
        brushDrawingRef.current = null
        polylineDrawingRef.current = null
        pendingPolylineTouchTapRef.current = null
        lastPolylineTouchTapRef.current = null
        rectangleGestureRef.current = null
        schedule()
        event.preventDefault()
      } else if (drawingStateRef.current.selectedId) {
        updateDrawingState((previous) => ({ ...previous, selectedId: null }))
        event.preventDefault()
      } else if (stateRef.current.crosshair) {
        stateRef.current.crosshair = null
        if (gridPanelContext?.syncCrosshair)
          gridPanelContext.publishCrosshairTime(null)
        schedule()
        event.preventDefault()
      }
    } else if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      drawingStateRef.current.selectedId
    ) {
      event.preventDefault()
      removeDrawing(drawingStateRef.current.selectedId)
    }
  }

  const onDoubleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (onAxis(event)) {
      setPriceScale((prev) => ({ ...prev, manualRange: null }))
      return
    }
    if (drawingStateRef.current.tool === 'polyline') {
      finishPolyline()
      event.preventDefault()
      return
    }
    if (drawingStateRef.current.tool !== 'cursor') return
    const scene = drawingSceneRef.current
    const rect = event.currentTarget.getBoundingClientRect()
    if (
      scene &&
      hitTestDrawing(
        event.clientX - rect.left,
        event.clientY - rect.top,
        drawingStateRef.current.objects,
        barsRef.current,
        scene.viewport,
        scene.geometry,
        scene.scale,
        8,
        drawingStateRef.current.hideAll,
        (price) =>
          formatPrimaryPriceLabel(
            scene.scale,
            scene.step,
            price,
            scene.pricePrecision,
            scene.symbolPricePrecision,
          ),
      )
    )
      return
    stateRef.current.viewport = null
    setActiveRange(null)
    schedule()
  }

  const locateTime = useCallback(
    (time: number): boolean => {
      const series = barsRef.current
      if (!series.length || series[0]!.time > time) return false
      let low = 0
      let high = series.length - 1
      while (low < high) {
        const middle = Math.ceil((low + high) / 2)
        if (series[middle]!.time <= time) low = middle
        else high = middle - 1
      }
      const count = Math.min(effectiveDefaultVisibleBars, series.length)
      const first = Math.max(
        0,
        Math.min(series.length - count, low - Math.floor(count / 2)),
      )
      const last = first + count - 1
      const step =
        last + 1 < series.length
          ? series[last + 1]!.time - series[last]!.time
          : last > 0
            ? series[last]!.time - series[last - 1]!.time
            : intervalDurationMs(currentInterval)
      const state = stateRef.current
      if (!state.size) return false
      const geometry = computeGeometry(
        state.size.width,
        state.size.height,
        priceRef.current.side,
        separateIndicatorCountRef.current,
        marksRef.current.timescaleMarks.length,
      )
      const bounds = createViewportBounds(geometry.plotWidth, series.length)
      state.viewport =
        viewportForTimeRange(
          series,
          series[first]!.time,
          series[last]!.time + step,
          bounds,
        ) ?? fitLastBars(count, bounds)
      state.crosshair = null
      setActiveRange(null)
      schedule()
      return true
    },
    [
      computeGeometry,
      currentInterval,
      effectiveDefaultVisibleBars,
      schedule,
      setActiveRange,
    ],
  )

  const submitGoTo = useCallback(
    (time: number) => {
      setGoToMessage(null)
      if (locateTime(time)) {
        setActiveDialog(null)
        return
      }
      if (feed) {
        pendingGoToRef.current = time
        goToLoadingStartedRef.current = false
        setGoToLoading(true)
        setHistoryTarget({ source, interval: currentInterval, from: time })
        return
      }
      setGoToMessage('No loaded bars are available at or before this UTC time.')
    },
    [
      currentInterval,
      feed,
      locateTime,
      setActiveDialog,
      setGoToLoading,
      setGoToMessage,
      setHistoryTarget,
      source,
    ],
  )

  useEffect(() => {
    const target = pendingGoToRef.current
    if (target === null || !feed) return
    if (feedData.loading) {
      goToLoadingStartedRef.current = true
      return
    }
    if (!goToLoadingStartedRef.current) return
    pendingGoToRef.current = null
    goToLoadingStartedRef.current = false
    setGoToLoading(false)
    if (!locateTime(target)) {
      setGoToMessage('No history is available at or before this UTC time.')
      return
    }
    setHistoryTarget(null)
    setActiveDialog(null)
  }, [feed, feedData.loading, bars, locateTime])

  const dispatchQuickSearchCommand = useCallback(
    (command: QuickSearchCommand) => {
      const { action } = command
      if (action.type === 'drawing') {
        drawingPreviewRef.current = null
        brushDrawingRef.current = null
        rectangleGestureRef.current = null
        updateDrawingState((previous) => ({ ...previous, tool: action.tool }))
        schedule()
        setActiveDialog(null)
        return
      }
      if (action.type === 'settings') {
        setSettingsTab(action.tab)
        setActiveDialog('settings')
        return
      }
      if (action.type === 'dialog') {
        if (
          (action.dialog === 'saveLayout' ||
            action.dialog === 'chartLayouts') &&
          !effectiveLayoutStorage
        )
          return
        setActiveDialog(action.dialog)
        return
      }

      setActiveDialog(null)
      switch (action.command) {
        case 'resetChart':
          stateRef.current.viewport = null
          stateRef.current.crosshair = null
          setActiveRange(null)
          schedule()
          break
        case 'toggleFullscreen':
          fullscreen.toggle()
          break
        case 'removeAllDrawings':
          clearAllDrawings()
          break
        case 'exportChartData':
          performDataExport()
          break
        case 'downloadSnapshot':
          void performSnapshot('download')
          break
        case 'copySnapshot':
          void performSnapshot('copy')
          break
      }
    },
    [
      effectiveLayoutStorage,
      fullscreen,
      performSnapshot,
      performDataExport,
      clearAllDrawings,
      schedule,
      setActiveDialog,
      setActiveRange,
      updateDrawingState,
    ],
  )

  const classes = ['tc-chart', `tc-chart--${chartTheme.id}`]
  if (!topToolbarVisible) classes.push('tc-chart--top-hidden')
  if (className) classes.push(...className.trim().split(/\s+/).filter(Boolean))

  return (
    <div
      ref={rootRef}
      className={classes.join(' ')}
      role="group"
      aria-label={`${currentSymbol} chart`}
      tabIndex={-1}
      data-touch-tracking={touchTracking ? 'true' : undefined}
      onKeyDown={onRootKeyDown}
      // React's style type has no slot for custom properties.
      style={
        {
          ...variables,
          '--tc-comparison-legend-offset': `${comparisonSymbols.length * 28}px`,
        } as CSSProperties
      }
    >
      {topToolbarVisible && (
        <TopToolbar
          chartStyle={currentStyle}
          onChartStyleSelect={selectStyle}
          symbol={currentSymbol}
          datafeed={feed}
          onSymbolSelect={selectSymbol}
          onCompareSelect={addComparisonSymbol}
          indicatorDefinitions={definitions}
          onAddIndicator={addIndicator}
          indicatorTemplateStorage={effectiveIndicatorTemplateStorage}
          indicatorConfigs={activeIndicatorConfigs}
          onApplyIndicatorTemplate={applyIndicatorTemplate}
          settingsRef={settingsTriggerRef}
          saveLayoutRef={layoutSaveTriggerRef}
          chartLayoutsRef={chartLayoutsTriggerRef}
          quickSearchRef={quickSearchTriggerRef}
          onQuickSearchOpen={openQuickSearch}
          layoutStorageAvailable={effectiveLayoutStorage !== null}
          snapshotAvailable={snapshotCapabilities.canvas}
          clipboardImageAvailable={snapshotCapabilities.clipboard}
          onSnapshotDownload={onSnapshotDownload}
          onSnapshotCopy={onSnapshotCopy}
          activeDialog={activeDialog}
          onDialogChange={setActiveDialog}
          interval={currentInterval}
          onIntervalSelect={selectInterval}
          intervalDisabled={!intervalControlsEnabled}
          variables={variables}
          fullscreen={fullscreen}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undoDrawing}
          onRedo={redoDrawing}
          options={topToolbarOptions}
        />
      )}
      {snapshotFeedback && (
        <div
          className={
            snapshotFeedback.kind === 'error'
              ? 'tc-snapshot-status tc-snapshot-status--error'
              : 'tc-snapshot-status'
          }
          role={snapshotFeedback.kind === 'error' ? 'alert' : 'status'}
        >
          {snapshotFeedback.message}
        </div>
      )}
      {activeDialog === 'saveLayout' && effectiveLayoutStorage && (
        <SaveLayoutDialog
          open
          triggerRef={layoutSaveTriggerRef}
          initialName={activeLayout?.name ?? ''}
          canOverwrite={activeLayout !== null}
          variables={variables}
          onClose={() => setActiveDialog(null)}
          onSave={saveCurrentLayout}
        />
      )}
      {activeDialog === 'chartLayouts' && (
        <ChartLayoutsDialog
          open
          triggerRef={chartLayoutsTriggerRef}
          storage={effectiveLayoutStorage}
          variables={variables}
          onClose={() => setActiveDialog(null)}
          onLoad={loadLayoutRecord}
          onDeleted={(id) =>
            setActiveLayout((previous) =>
              previous?.id === id ? null : previous,
            )
          }
        />
      )}
      {activeDialog === 'quickSearch' && (
        <QuickSearchDialog
          open
          triggerRef={quickSearchReturnRef}
          variables={variables}
          commands={quickSearchCommands}
          onClose={() => setActiveDialog(null)}
          onSelect={dispatchQuickSearchCommand}
        />
      )}
      <SettingsDialog
        open={activeDialog === 'settings'}
        triggerRef={settingsTriggerRef}
        onClose={() => setActiveDialog(null)}
        activeTab={settingsTab}
        onActiveTabChange={setSettingsTab}
        variables={variables}
        symbol={currentSymbol}
        description={
          symbolDescription ??
          (feed ? (feedData.info?.description ?? currentSymbol) : 'Demo')
        }
        exchange={
          exchange ?? (feed ? (feedData.info?.exchange ?? '') : 'Synthetic')
        }
        info={feedData.info}
        showOHLC={showOHLC}
        showChange={showChange}
        showVolume={showVolume}
        showVolumeOverlay={showVolumeOverlay}
        showHorizontalGrid={showHorizontalGrid}
        showVerticalGrid={showVerticalGrid}
        showLastPriceLine={showLastPriceLine}
        onShowOHLCChange={setShowOHLC}
        onShowChangeChange={setShowChange}
        onShowVolumeChange={setShowVolume}
        onShowVolumeOverlayChange={setShowVolumeOverlay}
        onShowHorizontalGridChange={setShowHorizontalGrid}
        onShowVerticalGridChange={setShowVerticalGrid}
        onShowLastPriceLineChange={setShowLastPriceLine}
        priceScale={priceScale}
        canLog={availability.canLog}
        canRelative={availability.canRelative}
        onModeChange={axisControls.onModeChange}
        onToggleAuto={axisControls.onToggleAuto}
        onInvert={() =>
          setPriceScale((prev) => ({ ...prev, inverted: !prev.inverted }))
        }
        onMoveSide={() =>
          setPriceScale((prev) => ({
            ...prev,
            side: prev.side === 'left' ? 'right' : 'left',
          }))
        }
        theme={currentTheme}
        onThemeChange={(next) => setThemeOverride({ prop: theme, value: next })}
      />
      <div
        className={
          !drawingToolbarVisible || leftHidden
            ? 'tc-chart__body is-left-hidden'
            : 'tc-chart__body'
        }
      >
        {drawingToolbarVisible && (
          <LeftToolbar
            hidden={leftHidden}
            onToggleHidden={() => setLeftHidden((value) => !value)}
            objectTreeRef={objectTreeTriggerRef}
            onOpenObjectTree={() => setActiveDialog('objectTree')}
            tool={drawingState.tool}
            onToolChange={(tool) => {
              drawingPreviewRef.current = null
              brushDrawingRef.current = null
              rectangleGestureRef.current = null
              measurementRef.current = null
              updateDrawingState((previous) => ({ ...previous, tool }))
              schedule()
            }}
            magnetMode={drawingState.magnetMode}
            onMagnetModeChange={(magnetMode) =>
              updateDrawingState((previous) => ({ ...previous, magnetMode }))
            }
            stayInDrawingMode={drawingState.stayInDrawingMode}
            onStayInDrawingModeChange={() =>
              updateDrawingState((previous) => ({
                ...previous,
                stayInDrawingMode: !previous.stayInDrawingMode,
              }))
            }
            lockAll={drawingState.lockAll}
            onLockAllChange={() =>
              updateDrawingState((previous) => ({
                ...previous,
                lockAll: !previous.lockAll,
              }))
            }
            hideAll={drawingState.hideAll}
            onHideAllChange={() =>
              updateDrawingState((previous) => ({
                ...previous,
                hideAll: !previous.hideAll,
              }))
            }
            hasDrawings={drawingState.objects.length > 0}
            onClearAll={clearAllDrawings}
            variables={variables}
            options={drawingToolbarOptions}
            toolVisibility={drawingTools}
          />
        )}
        <div className="tc-chart__main">
          <div
            ref={plotRef}
            className={
              priceScale.side === 'left'
                ? 'tc-chart__plot is-axis-left'
                : 'tc-chart__plot'
            }
          >
            <div
              ref={stageRef}
              className="tc-chart__stage"
              role="img"
              tabIndex={0}
              onKeyDown={onPlotKeyDown}
              aria-label={`${currentSymbol} ${currentInterval} ${styleLabel} chart with ${displayBars.length} bars`}
            >
              <canvas
                ref={mainRef}
                className="tc-chart__canvas"
                aria-hidden="true"
              />
              <canvas
                ref={overlayRef}
                className="tc-chart__overlay"
                aria-hidden="true"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                onPointerLeave={onPointerLeave}
                onClick={handleBarClick}
                onDoubleClick={onDoubleClick}
                onContextMenu={(event) => {
                  if (onAxis(event)) {
                    event.preventDefault()
                    setChartContextMenu(null)
                    setTimeAxisMenu(null)
                    setAxisMenu({ x: event.clientX, y: event.clientY })
                    return
                  }
                  const scene = drawingSceneRef.current
                  if (!scene) return
                  const geometry = scene.geometry
                  const rect = event.currentTarget.getBoundingClientRect()
                  const x = event.clientX - rect.left
                  const y = event.clientY - rect.top
                  if (
                    x >= geometry.plotX &&
                    x < geometry.plotX + geometry.plotWidth &&
                    y >= geometry.timeAxisY &&
                    y < geometry.height
                  ) {
                    event.preventDefault()
                    setAxisMenu(null)
                    setChartContextMenu(null)
                    setTimeAxisMenu({ x: event.clientX, y: event.clientY })
                    return
                  }
                  if (
                    x < geometry.plotX ||
                    x >= geometry.plotX + geometry.plotWidth ||
                    y < 0 ||
                    y >= geometry.plotTotalHeight
                  )
                    return
                  event.preventDefault()
                  setAxisMenu(null)
                  setTimeAxisMenu(null)
                  const rawPrice =
                    y < geometry.plotHeight ? scene.scale.fromY(y) : null
                  setChartContextMenu({
                    x: event.clientX,
                    y: event.clientY,
                    price:
                      rawPrice !== null && Number.isFinite(rawPrice)
                        ? rawPrice
                        : null,
                  })
                }}
              />
            </div>
            {feedData.connectionError && (
              <div className="tc-chart__connection-error" role="alert">
                <span>{feedData.connectionError}</span>
                <button
                  type="button"
                  disabled={feedData.loading}
                  onClick={feedData.retryConnection}
                >
                  Retry datafeed connection
                </button>
              </div>
            )}
            {feedData.historyError && (
              <div className="tc-chart__history-error" role="alert">
                <span>{feedData.historyError}</span>
                <button
                  type="button"
                  disabled={feedData.loading}
                  onClick={feedData.retryHistory}
                >
                  Retry history load
                </button>
              </div>
            )}
            {feedData.streamStatus === 'disconnected' && (
              <div className="tc-chart__stream-status" role="status">
                <span>Live updates disconnected.</span>
                <button type="button" onClick={feedData.retryStream}>
                  Retry live updates
                </button>
              </div>
            )}
            {feedData.historyEmpty &&
              feedData.bars.length === 0 &&
              !feedData.historyError && (
                <div className="tc-chart__history-empty" role="status">
                  No chart history is available.
                </div>
              )}
            <MarkOverlay
              ref={markOverlayRef}
              chartMarks={marks.chartMarks}
              timescaleMarks={marks.timescaleMarks}
              displayTimeZone={displayTimeZone}
              interactive={drawingState.tool === 'cursor'}
              variables={variables}
            />
            <Legend
              ref={legendRef}
              bars={displayBars}
              symbol={currentSymbol}
              description={
                symbolDescription ??
                (feed ? (feedData.info?.description ?? currentSymbol) : 'Demo')
              }
              exchange={
                exchange ??
                (feed ? (feedData.info?.exchange ?? '') : 'Synthetic')
              }
              interval={currentInterval}
              onIntervalSelect={selectInterval}
              intervalDisabled={!intervalControlsEnabled}
              variables={variables}
              pricePrecision={effectivePricePrecision}
              showOHLC={showOHLC}
              showChange={showChange}
              showVolume={showVolume}
              touchTracking={touchTracking}
            />
            <ComparisonLegend
              ref={comparisonLegendRef}
              items={comparisonLegendItems}
              onRemove={removeComparisonSymbol}
            />
            <IndicatorLegend
              ref={indicatorLegendRef}
              indicators={indicatorResults}
              barCount={replayBars.length}
              settingsTriggerRef={indicatorSettingsTriggerRef}
              onOpenSettings={(instanceId) => {
                setSelectedIndicatorId(instanceId)
                setActiveDialog('indicatorSettings')
              }}
              onRemove={removeIndicator}
              touchTracking={touchTracking}
            />
            {indicatorPaneGeometry?.indicatorPanes.map((pane, index) => {
              const above =
                index === 0
                  ? 'price'
                  : separateIndicatorResults[index - 1]!.definition.name
              const below = separateIndicatorResults[index]!.definition.name
              return (
                <button
                  key={`indicator-pane-separator-${index}`}
                  type="button"
                  role="separator"
                  aria-orientation="horizontal"
                  aria-label={`Resize ${above} and ${below} panes`}
                  aria-valuemin={PANE_MIN_HEIGHT}
                  aria-valuemax={PANE_MAX_HEIGHT}
                  aria-valuenow={pane.height}
                  aria-valuetext={`${pane.height} pixels`}
                  className="tc-indicator-pane-separator"
                  data-dragging={activePaneSeparator === index}
                  style={{
                    top: pane.top - PANE_GAP / 2 - 4,
                    left: indicatorPaneGeometry.plotX,
                    width: indicatorPaneGeometry.plotWidth,
                  }}
                  onPointerDown={(event) =>
                    onPaneSeparatorPointerDown(index, event)
                  }
                  onPointerMove={(event) =>
                    onPaneSeparatorPointerMove(index, event)
                  }
                  onPointerUp={(event) =>
                    onPaneSeparatorPointerEnd(index, event)
                  }
                  onPointerCancel={(event) =>
                    onPaneSeparatorPointerEnd(index, event)
                  }
                  onKeyDown={(event) => onPaneSeparatorKeyDown(index, event)}
                />
              )
            })}
            <PriceScaleMenu
              {...axisControls}
              variables={variables}
              point={axisMenu}
              onOpen={() => {
                const rect = plotRef.current?.getBoundingClientRect()
                if (rect)
                  setAxisMenu({
                    x:
                      priceScale.side === 'left'
                        ? rect.left
                        : rect.right - CHART_LAYOUT.priceAxisWidth,
                    y: rect.top + rect.height / 2,
                  })
              }}
              onClose={() => setAxisMenu(null)}
              onInvert={() =>
                setPriceScale((prev) => ({ ...prev, inverted: !prev.inverted }))
              }
              onMoveSide={() =>
                setPriceScale((prev) => ({
                  ...prev,
                  side: prev.side === 'left' ? 'right' : 'left',
                }))
              }
            />
            <TimeScaleMenu
              anchorRef={stageRef}
              point={timeAxisMenu}
              variables={variables}
              onClose={() => setTimeAxisMenu(null)}
              onReset={() => {
                stateRef.current.viewport = null
                stateRef.current.crosshair = null
                setActiveRange(null)
                setTimeAxisMenu(null)
                schedule()
              }}
              onGoToDate={() => {
                setGoToMessage(null)
                setTimeAxisMenu(null)
                setActiveDialog('goTo')
              }}
            />
            {chartContextMenu && (
              <ChartContextMenu
                point={chartContextMenu}
                anchorRef={rootRef}
                variables={variables}
                hasDrawings={drawingState.objects.length > 0}
                hasChartData={replayBars.length > 0}
                hasPriceAlerts={priceAlerts.length > 0}
                canCreatePriceAlert={
                  chartContextMenu.price !== null &&
                  bars.length > 0 &&
                  drawingState.tool === 'cursor' &&
                  activeReplayIndex === null &&
                  !activeReplaySelecting
                }
                hideAllDrawings={drawingState.hideAll}
                onClose={() => setChartContextMenu(null)}
                onResetView={() => {
                  stateRef.current.viewport = null
                  stateRef.current.crosshair = null
                  setActiveRange(null)
                  schedule()
                }}
                onExportData={performDataExport}
                onAddPriceAlert={() => {
                  setPendingPriceAlert(chartContextMenu.price)
                  setChartContextMenu(null)
                  setActiveDialog('priceAlerts')
                }}
                onManagePriceAlerts={() => {
                  setPendingPriceAlert(null)
                  setChartContextMenu(null)
                  setActiveDialog('priceAlerts')
                }}
                onAddTextNote={() => {
                  drawingPreviewRef.current = null
                  brushDrawingRef.current = null
                  rectangleGestureRef.current = null
                  updateDrawingState((previous) => ({
                    ...previous,
                    tool: 'text',
                  }))
                  schedule()
                }}
                onOpenObjectTree={() => setActiveDialog('objectTree')}
                onOpenSettings={() => setActiveDialog('settings')}
                onToggleDrawingVisibility={() =>
                  updateDrawingState((previous) => ({
                    ...previous,
                    hideAll: !previous.hideAll,
                  }))
                }
                onRemoveAllDrawings={clearAllDrawings}
              />
            )}
            {priceAlertAnnouncement && (
              <div
                className="tc-chart__price-alert-announcement"
                role="status"
                aria-live="polite"
              >
                {priceAlertAnnouncement}
              </div>
            )}
            <TouchNavigationControls
              open={touchNavigationOpen}
              onClose={() => setTouchNavigationOpen(false)}
              onZoomIn={() => runTouchNavigation('zoomIn')}
              onZoomOut={() => runTouchNavigation('zoomOut')}
              onScrollLeft={() => runTouchNavigation('scrollLeft')}
              onScrollRight={() => runTouchNavigation('scrollRight')}
            />
          </div>
          {bottomToolbarVisible && (
            <BottomToolbar
              {...axisControls}
              activeRange={selectedRange}
              onRangeSelect={selectRange}
              showGoToLatest={showGoToLatest}
              onGoToLatest={goToLatest}
              rangesDisabled={
                !intervalControlsEnabled ||
                activeReplayIndex !== null ||
                activeReplaySelecting
              }
              replayEnabled={bars.length >= 2}
              replayActive={activeReplayIndex !== null}
              replaySelecting={activeReplaySelecting}
              replayPlaying={activeReplayPlaying}
              replayPosition={activeReplayIndex ?? 0}
              replayTotal={bars.length}
              replaySpeed={replaySpeed}
              onReplaySpeedChange={setReplaySpeed}
              onReplayStart={beginReplaySelection}
              onReplayCancelSelection={cancelReplaySelection}
              onReplayPlayPause={toggleReplayPlaying}
              onReplayStep={stepReplay}
              onReplayExit={exitReplay}
              goToRef={goToTriggerRef}
              timezoneRef={timezoneTriggerRef}
              timezoneLabel={timezoneLabel}
              timezoneDialogOpen={activeDialog === 'timezone'}
              onOpenTimezone={() => setActiveDialog('timezone')}
              sessionEnabled={sessionEnabled}
              sessionMode={sessionMode}
              onSessionModeChange={setSessionMode}
              variables={variables}
              onOpenGoTo={() => {
                setGoToMessage(null)
                setActiveDialog('goTo')
              }}
              options={bottomToolbarOptions}
            />
          )}
          <ObjectTreeDialog
            open={activeDialog === 'objectTree'}
            triggerRef={objectTreeTriggerRef}
            variables={variables}
            onClose={() => setActiveDialog(null)}
            objects={drawingState.objects}
            selectedId={drawingState.selectedId}
            hideAll={drawingState.hideAll}
            lockAll={drawingState.lockAll}
            onSelect={selectDrawing}
            onToggleHidden={(id) => toggleDrawing(id, 'hidden')}
            onToggleLocked={(id) => toggleDrawing(id, 'locked')}
            onRemove={removeDrawing}
            onUpdateText={updateTextDrawing}
            onUpdateStyle={updateDrawingStyle}
            lineStyleDefaults={lineStyleDefaults}
            onResetLineStyleDefault={resetLineStyleDefault}
            onUpdateFibonacciLevels={(id, fibLevels) =>
              updateDrawingState((previous) => ({
                ...previous,
                objects: previous.objects.map((object) =>
                  object.id === id ? { ...object, fibLevels } : object,
                ),
              }))
            }
          />
          {activeDialog === 'textAnnotation' &&
            (pendingTextAnchor ||
              pendingCalloutAnchors ||
              pendingPriceNoteAnchors) && (
              <TextAnnotationDialog
                key={
                  pendingPriceNoteAnchors
                    ? 'price-note'
                    : pendingCalloutAnchors
                      ? 'callout'
                      : 'text'
                }
                open
                triggerRef={stageRef}
                variables={variables}
                title={
                  pendingPriceNoteAnchors
                    ? 'Price Note'
                    : pendingCalloutAnchors
                      ? 'Callout text'
                      : undefined
                }
                fieldLabel={pendingPriceNoteAnchors ? 'Note' : undefined}
                saveLabel={
                  pendingPriceNoteAnchors
                    ? 'Save Price Note'
                    : pendingCalloutAnchors
                      ? 'Save callout'
                      : undefined
                }
                allowEmpty={pendingPriceNoteAnchors !== null}
                onClose={() => {
                  drawingPreviewRef.current = null
                  setPendingTextAnchor(null)
                  setPendingCalloutAnchors(null)
                  setPendingPriceNoteAnchors(null)
                  setActiveDialog(null)
                  updateDrawingState((previous) => ({
                    ...previous,
                    tool: 'cursor',
                  }))
                  schedule()
                }}
                onSave={(text) => {
                  if (pendingCalloutAnchors)
                    commitDrawing('callout', pendingCalloutAnchors, text)
                  else if (pendingPriceNoteAnchors)
                    commitDrawing('priceNote', pendingPriceNoteAnchors, text)
                  else if (pendingTextAnchor)
                    commitDrawing('text', [pendingTextAnchor], text)
                  setPendingTextAnchor(null)
                  setPendingCalloutAnchors(null)
                  setPendingPriceNoteAnchors(null)
                  setActiveDialog(null)
                }}
              />
            )}
          <GoToDialog
            open={activeDialog === 'goTo'}
            triggerRef={goToTriggerRef}
            variables={variables}
            onClose={() => {
              pendingGoToRef.current = null
              setGoToLoading(false)
              setActiveDialog(null)
            }}
            onSubmit={submitGoTo}
            loading={goToLoading}
            message={goToMessage}
          />
          <TimezoneDialog
            open={activeDialog === 'timezone'}
            triggerRef={timezoneTriggerRef}
            variables={variables}
            selected={selectedTimeZone}
            exchangeTimeZone={exchangeTimeZone}
            onClose={() => setActiveDialog(null)}
            onSelect={(next) => {
              setTimezoneSelection(next)
              setActiveDialog(null)
            }}
          />
          <PriceAlertsDialog
            key={`${activeDialog === 'priceAlerts' ? 'open' : 'closed'}:${pendingPriceAlert ?? ''}`}
            open={activeDialog === 'priceAlerts'}
            triggerRef={stageRef}
            variables={variables}
            initialPrice={pendingPriceAlert}
            alerts={priceAlerts}
            pricePrecision={effectivePricePrecision}
            onClose={() => {
              setPendingPriceAlert(null)
              setActiveDialog(null)
            }}
            onCreate={createLocalPriceAlert}
            onRemove={removeLocalPriceAlert}
          />
          {(() => {
            const selected = activeIndicatorConfigs.find(
              (item) => item.instanceId === selectedIndicatorId,
            )
            const definition =
              selected &&
              definitions.find((item) => item.id === selected.definitionId)
            return (
              <IndicatorSettingsDialog
                open={activeDialog === 'indicatorSettings'}
                triggerRef={indicatorSettingsTriggerRef}
                variables={variables}
                definition={definition ?? null}
                values={selected?.inputs ?? {}}
                onClose={() => {
                  setActiveDialog(null)
                  setSelectedIndicatorId(null)
                }}
                onChange={(values) =>
                  selected && updateIndicatorInputs(selected.instanceId, values)
                }
              />
            )
          })()}
        </div>
      </div>
    </div>
  )
}
