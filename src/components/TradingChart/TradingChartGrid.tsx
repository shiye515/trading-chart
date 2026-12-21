import {
  Children,
  useCallback,
  useEffect,
  useInsertionEffect,
  useRef,
  useState,
} from 'react'
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
  ReactNode,
} from 'react'
import type { Interval } from './intervals.js'
import type { TimeRange } from './model.js'
import type { PriceRange } from './scale.js'
import { ensureStyles } from './styles.js'
import {
  createChartGridWorkspaceId,
  parseChartGridWorkspaceState,
  resolveChartGridWorkspaceStorage,
} from './chartGridLayouts.js'
import type {
  ChartGridWorkspaceRecord,
  ChartGridWorkspaceStorage,
} from './chartGridLayouts.js'
import {
  TradingChartGridPanelScope,
  type TradingChartGridPanelController,
} from './TradingChartGridPanelContext.js'
import { ChartGridWorkspaceDialogs } from './ChartGridWorkspaceDialogs.js'
import {
  adjustGridSplitByKeyboard,
  GRID_SEPARATOR_SIZE,
  gridSplitFromPointer,
} from './gridResize.js'

export type TradingChartGridLayout =
  'single' | 'twoColumns' | 'twoRows' | 'four'

export interface TradingChartGridProps {
  /** Chart elements to arrange in the selected preset. */
  children: ReactNode
  /** Controlled layout preset. */
  layout?: TradingChartGridLayout
  /** Initial uncontrolled preset; defaults to `single`. */
  defaultLayout?: TradingChartGridLayout
  /** Reports layout requests in either controlled or uncontrolled mode. */
  onLayoutChange?: (layout: TradingChartGridLayout) => void
  /** Extra classes merged onto the grid root. */
  className?: string
  /** Sync the hovered bar time across visible chart panels; disabled by default. */
  syncCrosshair?: boolean
  /** Sync interval requests across visible chart panels; disabled by default. */
  syncInterval?: boolean
  /** Sync manual price ranges across visible same-symbol chart panels; disabled by default. */
  syncPriceScale?: boolean
  /** Sync search-selected symbols across visible datafeed-backed panels; disabled by default. */
  syncSymbol?: boolean
  /** Sync pan and wheel time ranges across visible chart panels; disabled by default. */
  syncTimeScale?: boolean
  /** Storage for named layouts that include the grid and each chart panel. */
  gridLayoutStorage?: ChartGridWorkspaceStorage | null
}

const GRID_PRESETS: readonly {
  id: TradingChartGridLayout
  label: string
  chartCount: number
}[] = [
  { id: 'single', label: 'Single chart', chartCount: 1 },
  { id: 'twoColumns', label: 'Two charts side by side', chartCount: 2 },
  { id: 'twoRows', label: 'Two charts stacked', chartCount: 2 },
  { id: 'four', label: 'Four charts', chartCount: 4 },
]

type GridSplitAxis = 'columns' | 'rows'

interface ActiveGridResize {
  axis: GridSplitAxis
  layout: TradingChartGridLayout
  pointerId: number
}

interface FocusedGridPanel {
  index: number
  layout: TradingChartGridLayout
}

const HIDDEN_PANEL_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  visibility: 'hidden',
  pointerEvents: 'none',
}

function panelPlacement(
  layout: TradingChartGridLayout,
  index: number,
): CSSProperties {
  if (layout === 'twoColumns')
    return { gridColumn: index === 0 ? '1' : '3', gridRow: '1' }
  if (layout === 'twoRows')
    return { gridColumn: '1', gridRow: index === 0 ? '1' : '3' }
  if (layout === 'four')
    return {
      gridColumn: index % 2 === 0 ? '1' : '3',
      gridRow: index < 2 ? '1' : '3',
    }
  return { gridColumn: '1', gridRow: '1' }
}

/** Arrange independent TradingChart instances in common multi-chart grids. */
export function TradingChartGrid({
  children,
  layout,
  defaultLayout = 'single',
  onLayoutChange,
  className,
  syncCrosshair = false,
  syncInterval = false,
  syncPriceScale = false,
  syncSymbol = false,
  syncTimeScale = false,
  gridLayoutStorage,
}: TradingChartGridProps): ReactElement {
  useInsertionEffect(ensureStyles, [])
  const [uncontrolledLayout, setUncontrolledLayout] = useState(defaultLayout)
  const selectedLayout = layout ?? uncontrolledLayout
  const panels = Children.toArray(children)
  const selectedPreset = GRID_PRESETS.find(
    (preset) => preset.id === selectedLayout,
  )!
  const visibleCount = Math.min(selectedPreset.chartCount, panels.length)
  const [columnSplit, setColumnSplit] = useState(0.5)
  const [rowSplit, setRowSplit] = useState(0.5)
  const [focusedPanel, setFocusedPanel] = useState<FocusedGridPanel | null>(
    null,
  )
  const [dragging, setDragging] = useState<{
    axis: GridSplitAxis
    layout: TradingChartGridLayout
  } | null>(null)
  const [workspaceStorageResolution, setWorkspaceStorageResolution] = useState<{
    configured: ChartGridWorkspaceStorage | null | undefined
    storage: ChartGridWorkspaceStorage | null
  } | null>(null)
  const [registeredPanelCount, setRegisteredPanelCount] = useState(0)
  const [workspaceDialog, setWorkspaceDialog] = useState<
    'save' | 'manage' | null
  >(null)
  const [activeWorkspace, setActiveWorkspace] = useState<{
    id: string
    name: string
  } | null>(null)
  const saveWorkspaceTriggerRef = useRef<HTMLButtonElement | null>(null)
  const manageWorkspaceTriggerRef = useRef<HTMLButtonElement | null>(null)
  const panesRef = useRef<HTMLDivElement | null>(null)
  const resizeRef = useRef<ActiveGridResize | null>(null)
  const panelControllers = useRef(
    new Map<number, TradingChartGridPanelController>(),
  )
  const rootClassName = ['tc-chart-grid', className].filter(Boolean).join(' ')
  const effectiveWorkspaceStorage =
    workspaceStorageResolution &&
    workspaceStorageResolution.configured === gridLayoutStorage
      ? workspaceStorageResolution.storage
      : null
  const workspaceReady =
    panels.length > 0 && registeredPanelCount === panels.length
  const activeFocusedPanel =
    focusedPanel?.layout === selectedLayout ? focusedPanel.index : null
  const hasColumnSplit =
    activeFocusedPanel === null &&
    (selectedLayout === 'twoColumns' || selectedLayout === 'four')
  const hasRowSplit =
    activeFocusedPanel === null &&
    (selectedLayout === 'twoRows' || selectedLayout === 'four')
  const gridTemplateColumns = hasColumnSplit
    ? `${columnSplit}fr ${GRID_SEPARATOR_SIZE}px ${1 - columnSplit}fr`
    : 'minmax(0, 1fr)'
  const gridTemplateRows = hasRowSplit
    ? `${rowSplit}fr ${GRID_SEPARATOR_SIZE}px ${1 - rowSplit}fr`
    : 'minmax(0, 1fr)'

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (!active) return
      setWorkspaceStorageResolution({
        configured: gridLayoutStorage,
        storage: resolveChartGridWorkspaceStorage(gridLayoutStorage),
      })
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [gridLayoutStorage])

  const registerPanel = useCallback(
    (index: number, controller: TradingChartGridPanelController | null) => {
      if (controller) panelControllers.current.set(index, controller)
      else panelControllers.current.delete(index)
      setRegisteredPanelCount(panelControllers.current.size)
    },
    [],
  )

  const publishCrosshairTime = useCallback(
    (sourceIndex: number, time: number | null) => {
      for (const [index, controller] of panelControllers.current) {
        if (index === sourceIndex) continue
        const visible =
          activeFocusedPanel === null
            ? index < visibleCount
            : index === activeFocusedPanel
        controller.setSyncedCrosshairTime(
          syncCrosshair && visible ? time : null,
        )
      }
    },
    [activeFocusedPanel, syncCrosshair, visibleCount],
  )

  const publishInterval = useCallback(
    (sourceIndex: number, interval: Interval) => {
      if (!syncInterval) return
      for (const [index, controller] of panelControllers.current) {
        if (index === sourceIndex) continue
        const visible =
          activeFocusedPanel === null
            ? index < visibleCount
            : index === activeFocusedPanel
        if (visible) controller.setSyncedInterval(interval)
      }
    },
    [activeFocusedPanel, syncInterval, visibleCount],
  )

  const publishTimeRange = useCallback(
    (sourceIndex: number, range: TimeRange) => {
      if (!syncTimeScale) return
      for (const [index, controller] of panelControllers.current) {
        if (index === sourceIndex) continue
        const visible =
          activeFocusedPanel === null
            ? index < visibleCount
            : index === activeFocusedPanel
        if (visible) controller.setSyncedTimeRange(range)
      }
    },
    [activeFocusedPanel, syncTimeScale, visibleCount],
  )

  const publishPriceRange = useCallback(
    (sourceIndex: number, range: PriceRange) => {
      if (!syncPriceScale) return
      const source = panelControllers.current.get(sourceIndex)
      if (!source) return
      const symbol = source.getSymbol()
      for (const [index, controller] of panelControllers.current) {
        if (index === sourceIndex || controller.getSymbol() !== symbol) continue
        const visible =
          activeFocusedPanel === null
            ? index < visibleCount
            : index === activeFocusedPanel
        if (visible) controller.setSyncedPriceRange(range)
      }
    },
    [activeFocusedPanel, syncPriceScale, visibleCount],
  )

  const publishSymbol = useCallback(
    (sourceIndex: number, symbol: string) => {
      if (!syncSymbol) return
      const source = panelControllers.current.get(sourceIndex)
      if (!source?.canSyncSymbol()) return
      for (const [index, controller] of panelControllers.current) {
        if (index === sourceIndex || !controller.canSyncSymbol()) continue
        const visible =
          activeFocusedPanel === null
            ? index < visibleCount
            : index === activeFocusedPanel
        if (visible) controller.setSyncedSymbol(symbol)
      }
    },
    [activeFocusedPanel, syncSymbol, visibleCount],
  )

  useEffect(() => {
    if (syncCrosshair) return
    for (const controller of panelControllers.current.values())
      controller.setSyncedCrosshairTime(null)
  }, [syncCrosshair])

  useEffect(() => {
    for (const [index, controller] of panelControllers.current) {
      const visible =
        activeFocusedPanel === null
          ? index < visibleCount
          : index === activeFocusedPanel
      if (!visible) controller.setSyncedCrosshairTime(null)
    }
  }, [activeFocusedPanel, selectedLayout, visibleCount])

  const selectLayout = (next: TradingChartGridLayout) => {
    const preset = GRID_PRESETS.find((item) => item.id === next)!
    if (panels.length < preset.chartCount) return
    setFocusedPanel(null)
    resizeRef.current = null
    setDragging(null)
    if (layout === undefined) setUncontrolledLayout(next)
    onLayoutChange?.(next)
  }

  const saveWorkspace = async (name: string, saveAsNew: boolean) => {
    if (!effectiveWorkspaceStorage)
      throw new Error('Chart grid workspace storage is unavailable.')
    if (!workspaceReady)
      throw new Error('Wait for every TradingChart panel to initialize.')
    const panelsState = panels.map((_, index) => {
      const controller = panelControllers.current.get(index)
      if (!controller)
        throw new Error(`Chart panel ${index + 1} cannot save workspace state.`)
      return controller.capture()
    })
    const record: ChartGridWorkspaceRecord = {
      id:
        !saveAsNew && activeWorkspace
          ? activeWorkspace.id
          : createChartGridWorkspaceId(),
      name,
      updatedAt: Date.now(),
      content: JSON.stringify({
        schemaVersion: 1,
        layout: selectedLayout,
        columnSplit,
        rowSplit,
        panels: panelsState,
      }),
    }
    await effectiveWorkspaceStorage.save(record)
    setActiveWorkspace({ id: record.id, name: record.name })
  }

  const loadWorkspace = async (record: ChartGridWorkspaceRecord) => {
    const state = parseChartGridWorkspaceState(record.content)
    if (state.panels.length !== panels.length)
      throw new Error(
        `This workspace has ${state.panels.length} panels; the current grid has ${panels.length}.`,
      )
    const controllers = panels.map((_, index) => {
      const controller = panelControllers.current.get(index)
      if (!controller)
        throw new Error(`Chart panel ${index + 1} is not ready to restore.`)
      return controller
    })
    const commits = await Promise.all(
      controllers.map((controller, index) =>
        controller.prepareRestore(state.panels[index]!),
      ),
    )

    if (layout !== undefined) onLayoutChange?.(state.layout)
    else setUncontrolledLayout(state.layout)
    setColumnSplit(state.columnSplit)
    setRowSplit(state.rowSplit)
    setFocusedPanel(null)
    resizeRef.current = null
    setDragging(null)
    commits.forEach((commit) => commit())
    setActiveWorkspace({ id: record.id, name: record.name })
  }

  const startResize =
    (axis: GridSplitAxis) => (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault()
      resizeRef.current = {
        axis,
        layout: selectedLayout,
        pointerId: event.pointerId,
      }
      setDragging({ axis, layout: selectedLayout })
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Synthetic test events may not be active pointer events.
      }
    }

  const moveResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = resizeRef.current
    if (
      !active ||
      active.pointerId !== event.pointerId ||
      active.layout !== selectedLayout
    )
      return
    const bounds = panesRef.current?.getBoundingClientRect()
    if (!bounds) return
    const ratio = gridSplitFromPointer(
      active.axis === 'columns' ? event.clientX : event.clientY,
      active.axis === 'columns' ? bounds.left : bounds.top,
      active.axis === 'columns' ? bounds.width : bounds.height,
    )
    if (ratio === null) return
    if (active.axis === 'columns') setColumnSplit(ratio)
    else setRowSplit(ratio)
  }

  const endResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (resizeRef.current?.pointerId !== event.pointerId) return
    resizeRef.current = null
    setDragging(null)
  }

  const adjustWithKeyboard = (
    axis: GridSplitAxis,
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    let direction: -1 | 1 | null = null
    if (axis === 'columns') {
      if (event.key === 'ArrowLeft') direction = -1
      else if (event.key === 'ArrowRight') direction = 1
    } else {
      if (event.key === 'ArrowUp') direction = -1
      else if (event.key === 'ArrowDown') direction = 1
    }
    if (direction === null) return
    event.preventDefault()
    if (axis === 'columns')
      setColumnSplit((current) =>
        adjustGridSplitByKeyboard(current, direction!),
      )
    else
      setRowSplit((current) => adjustGridSplitByKeyboard(current, direction!))
  }

  const renderSeparator = (
    axis: GridSplitAxis,
    label: string,
    gridColumn: string,
    gridRow: string,
  ) => {
    const value = axis === 'columns' ? columnSplit : rowSplit
    const percent = Math.round(value * 100)
    return (
      <div
        key={label}
        className={`tc-chart-grid__separator tc-chart-grid__separator--${axis}`}
        role="separator"
        aria-label={label}
        aria-orientation={axis === 'columns' ? 'vertical' : 'horizontal'}
        aria-valuemin={20}
        aria-valuemax={80}
        aria-valuenow={percent}
        aria-valuetext={`${percent}% ${axis === 'columns' ? 'left' : 'top'} panel`}
        data-dragging={
          dragging?.layout === selectedLayout && dragging.axis === axis
        }
        tabIndex={0}
        style={{ gridColumn, gridRow }}
        onPointerDown={startResize(axis)}
        onKeyDown={(event) => adjustWithKeyboard(axis, event)}
      />
    )
  }

  return (
    <div
      className={rootClassName}
      role="group"
      aria-label="Trading chart grid"
      data-layout={selectedLayout}
      data-sync-crosshair={syncCrosshair}
      data-sync-interval={syncInterval}
      data-sync-price-scale={syncPriceScale}
      data-sync-symbol={syncSymbol}
      data-sync-time-scale={syncTimeScale}
    >
      <div
        className="tc-chart-grid__controls"
        role="group"
        aria-label="Chart layout"
      >
        {GRID_PRESETS.map((preset) => {
          const available = panels.length >= preset.chartCount
          return (
            <button
              key={preset.id}
              className="tc-chart-grid__button"
              type="button"
              aria-label={preset.label}
              aria-pressed={selectedLayout === preset.id}
              aria-disabled={!available}
              disabled={!available}
              title={
                available
                  ? preset.label
                  : 'Add more chart panels to use this layout.'
              }
              onClick={() => selectLayout(preset.id)}
            >
              {preset.chartCount}
            </button>
          )
        })}
        <button
          ref={saveWorkspaceTriggerRef}
          className="tc-chart-grid__button"
          type="button"
          aria-label="Save chart grid layout"
          title={
            effectiveWorkspaceStorage && workspaceReady
              ? 'Save chart grid layout'
              : 'Workspace saving requires storage and TradingChart panels.'
          }
          disabled={!effectiveWorkspaceStorage || !workspaceReady}
          onClick={() => setWorkspaceDialog('save')}
        >
          Save
        </button>
        <button
          ref={manageWorkspaceTriggerRef}
          className="tc-chart-grid__button"
          type="button"
          aria-label="Chart grid layouts"
          title={
            effectiveWorkspaceStorage && workspaceReady
              ? 'Chart grid layouts'
              : 'Workspace layouts require storage and TradingChart panels.'
          }
          disabled={!effectiveWorkspaceStorage || !workspaceReady}
          onClick={() => setWorkspaceDialog('manage')}
        >
          Layouts
        </button>
      </div>
      <div
        className="tc-chart-grid__panes"
        ref={panesRef}
        data-layout={selectedLayout}
        style={{ gridTemplateColumns, gridTemplateRows }}
        onPointerMove={moveResize}
        onPointerUp={endResize}
        onPointerCancel={endResize}
      >
        {panels.map((panel, index) => {
          const visible =
            activeFocusedPanel === null
              ? index < visibleCount
              : index === activeFocusedPanel
          const panelFocused = activeFocusedPanel === index
          return (
            <div
              className="tc-chart-grid__panel"
              key={index}
              aria-hidden={visible ? undefined : true}
              data-visible={visible}
              data-focused={panelFocused}
              style={
                visible
                  ? panelFocused
                    ? { gridColumn: '1', gridRow: '1' }
                    : panelPlacement(selectedLayout, index)
                  : HIDDEN_PANEL_STYLE
              }
            >
              {selectedLayout !== 'single' && visible && (
                <div className="tc-chart-grid__panel-toolbar">
                  <button
                    className="tc-chart-grid__panel-action"
                    type="button"
                    aria-label={
                      panelFocused ? 'Restore chart grid' : 'Focus chart'
                    }
                    title={panelFocused ? 'Restore chart grid' : 'Focus chart'}
                    onClick={() =>
                      setFocusedPanel(
                        panelFocused ? null : { index, layout: selectedLayout },
                      )
                    }
                  >
                    {panelFocused ? 'Restore' : 'Focus'}
                  </button>
                </div>
              )}
              <TradingChartGridPanelScope
                index={index}
                registerPanel={registerPanel}
                broadcastCrosshairTime={publishCrosshairTime}
                broadcastInterval={publishInterval}
                broadcastPriceRange={publishPriceRange}
                broadcastSymbol={publishSymbol}
                broadcastTimeRange={publishTimeRange}
                syncCrosshair={syncCrosshair}
                syncInterval={syncInterval}
                syncPriceScale={syncPriceScale}
                syncSymbol={syncSymbol}
                syncTimeScale={syncTimeScale}
              >
                <div className="tc-chart-grid__panel-content">{panel}</div>
              </TradingChartGridPanelScope>
            </div>
          )
        })}
        {activeFocusedPanel === null &&
          panels.length >= selectedPreset.chartCount &&
          selectedLayout === 'twoColumns' &&
          renderSeparator('columns', 'Resize chart columns', '2', '1')}
        {activeFocusedPanel === null &&
          panels.length >= selectedPreset.chartCount &&
          selectedLayout === 'twoRows' &&
          renderSeparator('rows', 'Resize chart rows', '1', '2')}
        {activeFocusedPanel === null &&
          panels.length >= selectedPreset.chartCount &&
          selectedLayout === 'four' && (
            <>
              {renderSeparator('columns', 'Resize top chart columns', '2', '1')}
              {renderSeparator(
                'columns',
                'Resize bottom chart columns',
                '2',
                '3',
              )}
              {renderSeparator('rows', 'Resize left chart rows', '1', '2')}
              {renderSeparator('rows', 'Resize right chart rows', '3', '2')}
            </>
          )}
      </div>
      <ChartGridWorkspaceDialogs
        key={workspaceDialog ?? 'closed'}
        saveOpen={workspaceDialog === 'save'}
        manageOpen={workspaceDialog === 'manage'}
        triggerRef={
          workspaceDialog === 'save'
            ? saveWorkspaceTriggerRef
            : manageWorkspaceTriggerRef
        }
        initialName={activeWorkspace?.name}
        canOverwrite={activeWorkspace !== null}
        storage={effectiveWorkspaceStorage}
        onCloseSave={() => setWorkspaceDialog(null)}
        onCloseManage={() => setWorkspaceDialog(null)}
        onSave={saveWorkspace}
        onLoad={loadWorkspace}
        onDeleted={(id) => {
          if (activeWorkspace?.id === id) setActiveWorkspace(null)
        }}
      />
    </div>
  )
}
