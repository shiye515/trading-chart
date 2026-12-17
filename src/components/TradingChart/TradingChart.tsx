import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from 'react'
import { CHART_LAYOUT } from './defaults.js'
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
  DrawingObject,
  DrawingState,
  DrawingType,
} from './drawings/types.js'
import { isIconMarkerType } from './drawings/types.js'
import { createDefaultFibonacciLevels } from './drawings/fibonacci.js'
import {
  createDrawingHistory,
  redoDrawingHistory,
  recordDrawingHistory,
  undoDrawingHistory,
} from './drawings/history.js'
import { pointerToDrawingAnchor } from './drawings/coordinates.js'
import { hitTestDrawing } from './drawings/hitTest.js'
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
import type { ComparisonSeries } from './comparison.js'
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
  visibleTimeRange,
  zoomViewport,
  type Bar,
  type ViewportState,
} from './model.js'
import {
  computeGeometry,
  createViewportBounds,
  getPriceScaleInfo,
  prepareScene,
  renderMain,
  renderOverlay,
} from './renderer.js'
import {
  indexAtX,
  DEFAULT_PRICE_SCALE,
  dragPriceRange,
  type PriceScaleState,
} from './scale.js'
import { CHART_STYLES, heikinAshi, type ChartStyle } from './seriesStyles.js'
import { ensureStyles } from './styles.js'
import { createSyntheticBars } from './synthetic.js'
import { resolveTheme, themeVariables, type ChartThemeId } from './theme.js'
import { useFullscreen } from './useFullscreen.js'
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
import { GoToDialog } from './ui/GoToDialog.js'
import { TimezoneDialog } from './ui/TimezoneDialog.js'
import { MarkOverlay, type MarkOverlayHandle } from './ui/MarkOverlay.js'
import { SaveLayoutDialog } from './ui/SaveLayoutDialog.js'
import { ChartLayoutsDialog } from './ui/ChartLayoutsDialog.js'
import {
  IndicatorLegend,
  IndicatorSettingsDialog,
  type IndicatorLegendHandle,
} from './ui/IndicatorLegend.js'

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
  /** Initial style for an uncontrolled chart. Defaults to candles. */
  defaultChartStyle?: ChartStyle
  /** Controls the price series style. */
  chartStyle?: ChartStyle
  /** Reports a style selection in either mode. */
  onChartStyleChange?: (style: ChartStyle) => void
  /** Ticker of the instrument, shown in the toolbar; `DEMO` when omitted. */
  symbol?: string
  /** Name shown in the legend; `Demo` when omitted. */
  symbolDescription?: string
  /** Exchange or data source named in the legend; `Synthetic` when omitted. */
  exchange?: string
  /** Interval the chart starts with when `interval` is not passed. */
  defaultInterval?: Interval
  /**
   * The current interval, making the chart controlled. Together with
   * `onIntervalChange` this also enables the interval controls while custom
   * `data` is shown; the data has to match the interval then.
   */
  interval?: Interval
  /** Called with the interval the user picked, when the chart is controlled. */
  onIntervalChange?: (interval: Interval) => void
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
  magnet: false,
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
  defaultChartStyle = 'candles',
  chartStyle,
  onChartStyleChange,
  symbol = 'DEMO',
  symbolDescription,
  exchange,
  defaultInterval = DEFAULT_INTERVAL,
  interval,
  onIntervalChange,
  indicatorDefinitions,
  indicators,
  defaultIndicators,
  onIndicatorsChange,
  indicatorTemplateStorage,
  layoutStorage,
}: TradingChartProps = {}): ReactElement {
  // The stylesheet has to be in place before the shell is painted.
  useInsertionEffect(ensureStyles, [])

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
  const indicatorSettingsTriggerRef = useRef<HTMLElement | null>(null)
  const drawingPreviewRef = useRef<DrawingPreview | null>(null)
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
  const chartTheme = resolveTheme(currentTheme)
  const variables = useMemo(() => themeVariables(chartTheme), [chartTheme])

  const [internalInterval, setInternalInterval] = useState(defaultInterval)
  const [symbolState, setSymbolState] = useState({
    prop: symbol,
    value: symbol,
  })
  const currentSymbol = symbolState.prop === symbol ? symbolState.value : symbol
  const feed = data === undefined ? datafeed : undefined
  const query = feed ? currentSymbol : ''
  const source = useMemo(
    () => ({ feed, query, data, symbol: currentSymbol }),
    [feed, query, data, currentSymbol],
  )
  const selectSymbol = useCallback(
    (result: SymbolSearchResult) =>
      setSymbolState({ prop: symbol, value: result.symbol }),
    [symbol],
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
  const [pendingTextAnchor, setPendingTextAnchor] =
    useState<DrawingAnchor | null>(null)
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
  const quickSearchCommands = useMemo(
    () =>
      createQuickSearchCommands({
        hasDrawings: drawingState.objects.length > 0,
        layoutStorage: effectiveLayoutStorage !== null,
        fullscreen: fullscreen.supported,
        snapshot: snapshotCapabilities.canvas,
        clipboardImage: snapshotCapabilities.clipboard,
      }),
    [
      drawingState.objects.length,
      effectiveLayoutStorage,
      fullscreen.supported,
      snapshotCapabilities,
    ],
  )
  const openQuickSearch = useCallback((returnFocus: HTMLElement | null) => {
    quickSearchReturnRef.current = returnFocus ?? quickSearchTriggerRef.current
    setActiveDialog('quickSearch')
  }, [])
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
  )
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
  const pendingWindow = useRef<ReturnType<typeof visibleTimeRange>>(null)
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
    [activeIndicatorConfigs, selectedIndicatorId, setIndicatorConfigs],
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
      indicators: activeIndicatorConfigs,
      drawings: drawingState.objects,
      comparisonSymbols,
    }),
    [
      activeIndicatorConfigs,
      currentInterval,
      currentStyle,
      currentSymbol,
      currentTheme,
      comparisonSymbols,
      drawingState.objects,
      priceScale,
      selectedTimeZone,
      sessionMode,
      showChange,
      showOHLC,
      showVolume,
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
  const loadLayoutRecord = useCallback(
    async (record: ChartLayoutRecord) => {
      const generation = ++layoutLoadGenerationRef.current
      const layout = parseLayoutState(record.content)
      let prepared: PreparedFeedSymbol | null = null
      if (feed) {
        const configuration = feedData.configuration
        if (!configuration)
          throw new Error('Wait for the datafeed to finish initializing.')
        const info =
          feedData.info?.symbol === layout.symbol
            ? feedData.info
            : await feed.resolveSymbol(layout.symbol)
        if (generation !== layoutLoadGenerationRef.current) return
        if (info.symbol !== layout.symbol)
          throw new Error('The datafeed resolved a different symbol.')
        prepared = { feed, symbol: layout.symbol, info, configuration }
      }
      if (generation !== layoutLoadGenerationRef.current) return

      if (interval === undefined) setInternalInterval(layout.interval)
      else onIntervalChange?.(layout.interval)
      selectStyle(layout.chartStyle)
      if (indicators === undefined)
        setInternalIndicators(
          normalizeIndicatorConfig(layout.indicators, definitions),
        )
      else onIndicatorsChange?.(layout.indicators)
      setSymbolState({ prop: symbol, value: layout.symbol })
      setThemeOverride({ prop: theme, value: layout.theme })
      setTimezoneSelection(layout.displayTimeZone)
      setSessionMode(layout.sessionMode)
      setShowOHLC(layout.showOHLC)
      setShowChange(layout.showChange)
      setShowVolume(layout.showVolume)
      setPreparedFeedSymbol(prepared)
      setPendingLayoutRestore({ generation, state: layout })
      setActiveLayout({ id: record.id, name: record.name })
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
      selectStyle,
      symbol,
      theme,
    ],
  )
  const indicatorResults = useMemo(
    () => calculateIndicators(bars, activeIndicatorConfigs, definitions),
    [bars, activeIndicatorConfigs, definitions],
  )
  const separateIndicatorResults = indicatorResults.filter(
    (item) => item.definition.pane === 'separate',
  )
  const indicatorResultsRef = useRef(indicatorResults)
  const separateIndicatorCountRef = useRef(separateIndicatorResults.length)
  // The draw loop reads the latest series and theme without being re-created.
  const displayBars = useMemo(
    () => (currentStyle === 'heikinAshi' ? heikinAshi(bars) : bars),
    [bars, currentStyle],
  )
  const barsRef = useRef(displayBars)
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
        DEFAULT_VISIBLE_BARS,
        createViewportBounds(geometry.plotWidth, currentBars.length),
      )
    return (
      getPriceScaleInfo({
        bars: currentBars,
        viewport,
        geometry,
        theme: chartTheme,
        chartStyle: currentStyle,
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
    [feed, loadMore],
  )

  // The interval controls need either the chart's own data, or a controlled
  // interval so that the consumer supplies matching data.
  const intervalControlsEnabled =
    data === undefined ||
    (interval !== undefined && onIntervalChange !== undefined)

  const selectInterval = useCallback(
    (next: Interval) => {
      setActiveRange(null)
      onIntervalChange?.(next)
      if (interval === undefined) setInternalInterval(next)
    },
    [interval, onIntervalChange],
  )

  const selectRange = useCallback(
    (tab: RangeTabId) => {
      const range = RANGE_TABS.find((item) => item.id === tab)
      if (!range) return
      onIntervalChange?.(range.interval)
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
    [interval, onIntervalChange, feed, source],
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
        DEFAULT_VISIBLE_BARS,
        createViewportBounds(geometry.plotWidth, series.length),
      )
    }
    const viewport = state.viewport
    const nextMarkRange = visibleTimeRange(series, viewport, geometry.plotWidth)
    if (
      nextMarkRange?.from !== markRangeRef.current?.from ||
      nextMarkRange?.to !== markRangeRef.current?.to
    ) {
      markRangeRef.current = nextMarkRange
      setMarkRange(nextMarkRange)
    }
    const input = {
      bars: series,
      viewport,
      geometry,
      theme: chart,
      chartStyle: styleRef.current,
      priceScale: priceRef.current,
      comparisons: comparisonSeriesRef.current,
      indicators: indicatorResultsRef.current,
      drawings: drawingStateRef.current.objects,
      drawingPreview: drawingPreviewRef.current,
      selectedDrawingId: drawingStateRef.current.selectedId,
      hideDrawings: drawingStateRef.current.hideAll,
      lockAllDrawings: drawingStateRef.current.lockAll,
      displayTimeZone: displayTimeZoneRef.current,
    }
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
        measurement: measurementRef.current,
      })
    }
    // The legend follows the bar under the pointer, or the last bar.
    let hoveredIndex: number | null = null
    if (state.crosshair && series.length > 0) {
      const index = Math.round(
        indexAtX(
          state.crosshair.x - geometry.plotX,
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
      indicatorLegendRef.current?.update(hovered)
    } else {
      legendRef.current?.update(null, null)
      indicatorLegendRef.current?.update(series.length - 1)
    }
    comparisonLegendRef.current?.update(
      drawingSceneRef.current?.comparisonLines ?? [],
      hoveredIndex,
    )
  }, [setPriceScale])

  const schedule = useCallback(() => {
    if (frameRef.current !== null) return
    const run = () => {
      frameRef.current = null
      draw()
    }
    frameRef.current =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(run)
        : (window.setTimeout(run, 0) as unknown as number)
  }, [draw])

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
      if (type === 'text' && !text?.trim()) return
      const id = `drawing-${++drawingSequenceRef.current}`
      const object: DrawingObject = {
        id,
        type,
        anchors,
        style: { color: chartTheme.crosshairColor, lineWidth: 1.5 },
        ...(type === 'text' ? { text: text!.trim() } : {}),
        ...(type === 'fibonacciRetracement'
          ? { fibLevels: createDefaultFibonacciLevels() }
          : {}),
        locked: drawingStateRef.current.lockAll,
        hidden: false,
      }
      drawingPreviewRef.current = null
      rectangleGestureRef.current = null
      updateDrawingState((previous) => ({
        ...previous,
        objects: [...previous.objects, object],
        selectedId: id,
        tool: previous.stayInDrawingMode ? type : 'cursor',
      }))
      schedule()
    },
    [chartTheme.crosshairColor, schedule, updateDrawingState],
  )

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
        if (target?.type !== 'text' || target.text === text) return previous
        return {
          ...previous,
          objects: previous.objects.map((object) =>
            object.id === id ? { ...object, text } : object,
          ),
        }
      }),
    [updateDrawingState],
  )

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
    drawingDragRef.current = null
    rectangleGestureRef.current = null
    measurementRef.current = null
  }, [source])

  useEffect(() => {
    stateRef.current.axisDrag = null
  }, [currentInterval, currentStyle, source])

  useEffect(() => {
    barsRef.current = displayBars
    styleRef.current = currentStyle
    themeRef.current = chartTheme
    indicatorResultsRef.current = indicatorResults
    comparisonSeriesRef.current = comparisonSeries
    separateIndicatorCountRef.current = separateIndicatorResults.length
    schedule()
  }, [
    displayBars,
    currentStyle,
    chartTheme,
    comparisonSeries,
    indicatorResults,
    separateIndicatorResults.length,
    schedule,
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
      const window = visibleTimeRange(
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
          (applied.bars.length >= DEFAULT_VISIBLE_BARS ||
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
          const range = visibleTimeRange(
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
  }, [schedule, selectedRange])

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
      schedule()
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [schedule, browseHistory])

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
    magnet = drawingStateRef.current.magnet,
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
      magnet,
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
    const deltaPrice = pointer.price - drag.pointer.price
    updateDrawingState(
      (previous) => ({
        ...previous,
        objects: previous.objects.map((item) => {
          if (item.id !== drag.objectId) return item
          const anchors = item.anchors.map((anchor, index) => {
            if (drag.anchorIndex !== null && drag.anchorIndex !== index)
              return anchor
            return drag.anchorIndex === null
              ? {
                  time: anchor.time + deltaTime,
                  price: anchor.price + deltaPrice,
                }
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
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const drawing = drawingStateRef.current
    drawingDragRef.current = null
    if (drawing.tool !== 'cursor') {
      const anchor = drawingAnchorAt(
        x,
        y,
        drawing.tool !== 'zoomIn' && drawing.magnet,
      )
      if (!anchor) return
      stateRef.current.dragClientX = null
      stateRef.current.crosshair = { x, y }
      if (drawing.tool === 'measure') {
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
        setActiveDialog('textAnnotation')
        schedule()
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
            drawing.magnet &&
            scene !== null &&
            Math.abs(scene.scale.toY(anchor.price) - y) > 0.5,
        }
        if (drawing.tool === 'rectangle')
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
      )
    if (hit) {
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
      if (object && pointer && !object.locked && !drawing.lockAll)
        drawingDragRef.current = {
          objectId: object.id,
          anchorIndex: hit.anchorIndex,
          pointer,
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
      }
      state.crosshair = null
      schedule()
      return
    }
    if (drawingDragRef.current) {
      const pointer = drawingAnchorAt(x, y)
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
    if (drawing.tool !== 'cursor' && drawingPreviewRef.current) {
      const anchor = drawingAnchorAt(
        x,
        y,
        drawing.tool !== 'zoomIn' && drawing.magnet,
      )
      if (anchor) {
        const preview = drawingPreviewRef.current
        if (preview.type === 'rectangle') {
          const gesture = rectangleGestureRef.current
          if (gesture && Math.hypot(x - gesture.startX, y - gesture.startY) > 2)
            gesture.moved = true
        }
        drawingPreviewRef.current = {
          type: preview.type,
          anchors: [preview.anchors[0]!, anchor],
          snapped:
            drawing.tool !== 'zoomIn' &&
            drawing.magnet &&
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
      if (dx !== 0) browseHistory(state.viewport, geometry.plotWidth)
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
    const trackingTap = touchTrackingTapRef.current
    if (isTouch && trackingTap?.pointerId === event.pointerId) {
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
    const touchPress = touchPressRef.current
    if (isTouch && touchPress?.pointerId === event.pointerId) {
      window.clearTimeout(touchPress.timer)
      touchPressRef.current = null
      touchPointersRef.current.delete(event.pointerId)
      if (touchPress.triggered) {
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
    if (drawingStateRef.current.tool === 'zoomIn') {
      const rect = event.currentTarget.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const gesture = rectangleGestureRef.current
      const preview = drawingPreviewRef.current
      const start = preview?.type === 'rectangle' ? preview.anchors[0] : null
      const end = drawingAnchorAt(x, y, false) ?? preview?.anchors.at(-1)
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
      gesture?.moved &&
      preview?.type === 'rectangle' &&
      preview.anchors.length > 1
    )
      commitDrawing('rectangle', preview.anchors)
    else rectangleGestureRef.current = null
    if (isTouch && touchPointersRef.current.size === 0)
      touchSequenceConsumedRef.current = false
  }

  const onPointerCancel = (event: ReactPointerEvent<HTMLCanvasElement>) => {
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
    if (measurementRef.current?.dragging) measurementRef.current = null
    if (isTouch && touchPointersRef.current.size === 0)
      touchSequenceConsumedRef.current = false
    schedule()
  }

  const onPointerLeave = () => {
    if (touchTrackingRef.current) return
    stateRef.current.dragClientX = null
    stateRef.current.crosshair = null
    schedule()
  }

  const onPlotKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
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
        rectangleGestureRef.current = null
        schedule()
        event.preventDefault()
      } else if (drawingStateRef.current.selectedId) {
        updateDrawingState((previous) => ({ ...previous, selectedId: null }))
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
      const count = Math.min(DEFAULT_VISIBLE_BARS, series.length)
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
    [currentInterval, schedule],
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
    [currentInterval, feed, locateTime, source],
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
          drawingPreviewRef.current = null
          rectangleGestureRef.current = null
          updateDrawingState((previous) => ({
            ...previous,
            objects: [],
            selectedId: null,
          }))
          schedule()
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
      schedule,
      updateDrawingState,
    ],
  )

  const classes = ['tc-chart', `tc-chart--${chartTheme.id}`]
  if (className) classes.push(...className.trim().split(/\s+/).filter(Boolean))

  return (
    <div
      ref={rootRef}
      className={classes.join(' ')}
      role="group"
      aria-label={`${currentSymbol} chart`}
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
      />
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
        onShowOHLCChange={setShowOHLC}
        onShowChangeChange={setShowChange}
        onShowVolumeChange={setShowVolume}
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
          leftHidden ? 'tc-chart__body is-left-hidden' : 'tc-chart__body'
        }
      >
        <LeftToolbar
          hidden={leftHidden}
          onToggleHidden={() => setLeftHidden((value) => !value)}
          objectTreeRef={objectTreeTriggerRef}
          onOpenObjectTree={() => setActiveDialog('objectTree')}
          tool={drawingState.tool}
          onToolChange={(tool) => {
            drawingPreviewRef.current = null
            rectangleGestureRef.current = null
            measurementRef.current = null
            updateDrawingState((previous) => ({ ...previous, tool }))
            schedule()
          }}
          magnet={drawingState.magnet}
          onMagnetChange={() =>
            updateDrawingState((previous) => ({
              ...previous,
              magnet: !previous.magnet,
            }))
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
          onClearAll={() =>
            updateDrawingState((previous) => ({
              ...previous,
              objects: [],
              selectedId: null,
            }))
          }
          variables={variables}
        />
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
              aria-label={`${currentSymbol} ${currentInterval} ${styleLabel} chart with ${bars.length} bars`}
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
                onDoubleClick={onDoubleClick}
                onContextMenu={(event) => {
                  if (!onAxis(event)) return
                  event.preventDefault()
                  setTimeAxisMenu(null)
                  setAxisMenu({ x: event.clientX, y: event.clientY })
                }}
              />
            </div>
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
              barCount={bars.length}
              settingsTriggerRef={indicatorSettingsTriggerRef}
              onOpenSettings={(instanceId) => {
                setSelectedIndicatorId(instanceId)
                setActiveDialog('indicatorSettings')
              }}
              onRemove={removeIndicator}
              touchTracking={touchTracking}
            />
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
            <TouchNavigationControls
              open={touchNavigationOpen}
              onClose={() => setTouchNavigationOpen(false)}
              onZoomIn={() => runTouchNavigation('zoomIn')}
              onZoomOut={() => runTouchNavigation('zoomOut')}
              onScrollLeft={() => runTouchNavigation('scrollLeft')}
              onScrollRight={() => runTouchNavigation('scrollRight')}
            />
          </div>
          <BottomToolbar
            {...axisControls}
            activeRange={selectedRange}
            onRangeSelect={selectRange}
            rangesDisabled={!intervalControlsEnabled}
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
          />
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
            onUpdateFibonacciLevels={(id, fibLevels) =>
              updateDrawingState((previous) => ({
                ...previous,
                objects: previous.objects.map((object) =>
                  object.id === id ? { ...object, fibLevels } : object,
                ),
              }))
            }
          />
          {activeDialog === 'textAnnotation' && pendingTextAnchor && (
            <TextAnnotationDialog
              open
              triggerRef={stageRef}
              variables={variables}
              onClose={() => {
                setPendingTextAnchor(null)
                setActiveDialog(null)
                updateDrawingState((previous) => ({
                  ...previous,
                  tool: 'cursor',
                }))
              }}
              onSave={(text) => {
                commitDrawing('text', [pendingTextAnchor], text)
                setPendingTextAnchor(null)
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
