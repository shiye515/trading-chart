import { useContext, useEffect, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { TradingChartGrid } from './TradingChartGrid.js'
import { TradingChart } from './TradingChart.js'
import type { TradingChartGridLayout } from './TradingChartGrid.js'
import type { Interval } from './intervals.js'
import type { TimeRange } from './model.js'
import type { PriceRange } from './scale.js'
import type {
  DrawingMagnetMode,
  DrawingStyle,
  LineStyleDrawingType,
} from './drawings/types.js'
import { parseLayoutState, serializeLayoutState } from './layoutState.js'
import { TradingChartGridPanelContext } from './TradingChartGridPanelContext.js'
import type {
  ChartGridWorkspaceRecord,
  ChartGridWorkspaceStorage,
} from './chartGridLayouts.js'

afterEach(cleanup)

function Counter({ name }: { name: string }) {
  const [count, setCount] = useState(0)
  return (
    <button type="button" onClick={() => setCount((value) => value + 1)}>
      {name} {count}
    </button>
  )
}

function WorkspacePanel({ initial }: { initial: string }) {
  const [setting, setSetting] = useState(initial)
  const [symbol, setSymbol] = useState(initial)
  const [syncedTime, setSyncedTime] = useState<number | null>(null)
  const [syncedRange, setSyncedRange] = useState<TimeRange | null>(null)
  const [syncedPriceRange, setSyncedPriceRange] = useState<PriceRange | null>(
    null,
  )
  const [interval, setInterval] = useState<Interval>('5m')
  const context = useContext(TradingChartGridPanelContext)
  useEffect(() => {
    if (!context) return
    return context.register({
      capture: () => JSON.stringify(setting),
      canSyncSymbol: () => true,
      getSymbol: () => symbol,
      prepareRestore: async (content) => {
        const value = JSON.parse(content) as string
        if (value === 'reject') throw new Error('Panel could not restore.')
        return () => setSetting(value)
      },
      setSyncedCrosshairTime: setSyncedTime,
      setSyncedInterval: setInterval,
      setSyncedPriceRange,
      setSyncedSymbol: setSymbol,
      setSyncedTimeRange: setSyncedRange,
    })
  }, [context, initial, setting, symbol])
  const timestamp = initial === 'DEMO' ? 200 : initial === 'ACME' ? 300 : 400
  return (
    <div>
      <button type="button" onClick={() => setSetting(`${setting} changed`)}>
        Panel setting {setting}
      </button>
      <button
        type="button"
        aria-label={`Publish UTC time ${timestamp}`}
        onPointerMove={() => context?.publishCrosshairTime(timestamp)}
        onPointerLeave={() => context?.publishCrosshairTime(null)}
      >
        Hover time
      </button>
      <output data-testid={`synced-time-${initial}`}>
        {syncedTime ?? 'none'}
      </output>
      <button
        type="button"
        aria-label={`Publish interval from ${initial}`}
        onClick={() => context?.publishInterval('1h')}
      >
        Publish interval
      </button>
      <output data-testid={`interval-${initial}`}>{interval}</output>
      <button
        type="button"
        aria-label={`Publish time range from ${initial}`}
        onClick={() => context?.publishTimeRange({ from: 100, to: 200 })}
      >
        Publish time range
      </button>
      <output data-testid={`time-range-${initial}`}>
        {syncedRange ? `${syncedRange.from}-${syncedRange.to}` : 'none'}
      </output>
      <button
        type="button"
        aria-label={`Publish price range from ${initial}`}
        onClick={() => context?.publishPriceRange({ min: 10, max: 20 })}
      >
        Publish price range
      </button>
      <output data-testid={`price-range-${initial}`}>
        {syncedPriceRange
          ? `${syncedPriceRange.min}-${syncedPriceRange.max}`
          : 'none'}
      </output>
      <button
        type="button"
        aria-label={`Publish symbol from ${initial}`}
        onClick={() => {
          setSymbol('ALT')
          context?.publishSymbol('ALT')
        }}
      >
        Publish symbol
      </button>
      <output data-testid={`symbol-${initial}`}>{symbol}</output>
      <button
        type="button"
        aria-label={`Publish negative price range from ${initial}`}
        onClick={() => context?.publishPriceRange({ min: -10, max: 20 })}
      >
        Publish negative price range
      </button>
    </div>
  )
}

function memoryWorkspaceStorage(): ChartGridWorkspaceStorage {
  const records = new Map<string, ChartGridWorkspaceRecord>()
  return {
    async list() {
      return [...records.values()].map(({ id, name, updatedAt }) => ({
        id,
        name,
        updatedAt,
      }))
    },
    async get(id) {
      return records.get(id) ?? null
    },
    async save(record) {
      records.set(record.id, record)
    },
    async delete(id) {
      records.delete(id)
    },
  }
}

function StyleDefaultsWorkspacePanel({
  symbol,
  defaults,
  magnetMode,
  stayInDrawingMode,
  lockAll,
  hideAll,
}: {
  symbol: string
  defaults: Partial<Record<LineStyleDrawingType, DrawingStyle>>
  magnetMode: DrawingMagnetMode
  stayInDrawingMode: boolean
  lockAll: boolean
  hideAll: boolean
}) {
  const [current, setCurrent] = useState(defaults)
  const [currentMagnetMode, setCurrentMagnetMode] = useState(magnetMode)
  const [currentStayInDrawingMode, setCurrentStayInDrawingMode] =
    useState(stayInDrawingMode)
  const [currentLockAll, setCurrentLockAll] = useState(lockAll)
  const [currentHideAll, setCurrentHideAll] = useState(hideAll)
  const context = useContext(TradingChartGridPanelContext)
  useEffect(() => {
    if (!context) return
    return context.register({
      capture: () =>
        serializeLayoutState({
          symbol,
          interval: '5m',
          chartStyle: 'candles',
          theme: 'light',
          priceScale: {
            mode: 'regular',
            side: 'right',
            inverted: false,
            manualRange: null,
          },
          displayTimeZone: 'UTC',
          sessionMode: 'regular',
          showOHLC: true,
          showChange: true,
          showVolume: true,
          showVolumeOverlay: true,
          showHorizontalGrid: true,
          showVerticalGrid: true,
          showLastPriceLine: true,
          indicators: [],
          drawings: [],
          magnetMode: currentMagnetMode,
          stayInDrawingMode: currentStayInDrawingMode,
          lockAll: currentLockAll,
          hideAll: currentHideAll,
          drawingStyleDefaults: current,
        }),
      prepareRestore: async (content) => {
        const restored = parseLayoutState(content)
        return () => {
          setCurrent(restored.drawingStyleDefaults ?? {})
          setCurrentMagnetMode(restored.magnetMode)
          setCurrentStayInDrawingMode(restored.stayInDrawingMode)
          setCurrentLockAll(restored.lockAll)
          setCurrentHideAll(restored.hideAll)
        }
      },
      canSyncSymbol: () => true,
      getSymbol: () => symbol,
      setSyncedSymbol: () => {},
      setSyncedCrosshairTime: () => {},
      setSyncedInterval: () => {},
      setSyncedPriceRange: () => {},
      setSyncedTimeRange: () => {},
    })
  }, [
    context,
    current,
    currentHideAll,
    currentLockAll,
    currentMagnetMode,
    currentStayInDrawingMode,
    symbol,
  ])
  return (
    <div>
      <output data-testid={`line-defaults-${symbol}`}>
        {JSON.stringify(current)}
      </output>
      <output data-testid={`magnet-mode-${symbol}`}>{currentMagnetMode}</output>
      <output data-testid={`stay-mode-${symbol}`}>
        {String(currentStayInDrawingMode)}
      </output>
      <output data-testid={`lock-all-${symbol}`}>
        {String(currentLockAll)}
      </output>
      <output data-testid={`hide-all-${symbol}`}>
        {String(currentHideAll)}
      </output>
      <button type="button" onClick={() => setCurrent({})}>
        Clear {symbol} defaults
      </button>
      <button type="button" onClick={() => setCurrentMagnetMode('off')}>
        Set {symbol} Magnet Off
      </button>
      <button type="button" onClick={() => setCurrentStayInDrawingMode(false)}>
        Disable {symbol} Stay in drawing mode
      </button>
      <button
        type="button"
        onClick={() => {
          setCurrentLockAll(false)
          setCurrentHideAll(false)
        }}
      >
        Clear {symbol} global modes
      </button>
    </div>
  )
}

describe('TradingChartGrid', () => {
  it('shows the single preset by default and disables layouts without enough children', () => {
    const { container } = render(
      <TradingChartGrid>
        <div data-testid="chart-one" />
        <div data-testid="chart-two" />
      </TradingChartGrid>,
    )
    const grid = screen.getByRole('group', { name: 'Trading chart grid' })
    const panels = Array.from(
      container.querySelectorAll('.tc-chart-grid__panel'),
    )
    expect(grid).toHaveAttribute('data-layout', 'single')
    expect(panels.map((panel) => panel.getAttribute('data-visible'))).toEqual([
      'true',
      'false',
    ])
    expect(
      screen.getByRole('button', { name: 'Single chart' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryAllByRole('separator')).toHaveLength(0)
    expect(
      screen.queryAllByRole('button', { name: 'Focus chart' }),
    ).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Four charts' })).toBeDisabled()
  })

  it('disables workspace controls when grid persistence is explicitly unavailable', () => {
    render(
      <TradingChartGrid gridLayoutStorage={null}>
        <div />
        <div />
      </TradingChartGrid>,
    )
    expect(
      screen.getByRole('button', { name: 'Save chart grid layout' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Chart grid layouts' }),
    ).toBeDisabled()
  })

  it('disables workspace controls when children do not expose TradingChart state', async () => {
    render(
      <TradingChartGrid gridLayoutStorage={memoryWorkspaceStorage()}>
        <div>Custom panel one</div>
        <div>Custom panel two</div>
      </TradingChartGrid>,
    )
    const save = screen.getByRole('button', {
      name: 'Save chart grid layout',
    })
    const manage = screen.getByRole('button', { name: 'Chart grid layouts' })
    await waitFor(() => {
      expect(save).toBeDisabled()
      expect(manage).toBeDisabled()
    })
  })

  it('selects two-column, two-row and four-panel presets', () => {
    const { container } = render(
      <TradingChartGrid>
        <div />
        <div />
        <div />
        <div />
      </TradingChartGrid>,
    )
    const grid = screen.getByRole('group', { name: 'Trading chart grid' })
    const panes = container.querySelector('.tc-chart-grid__panes')!
    for (const [layout, buttonName, columns, rows, separatorCount] of [
      [
        'twoColumns',
        'Two charts side by side',
        '0.5fr 8px 0.5fr',
        'minmax(0, 1fr)',
        1,
      ],
      ['twoRows', 'Two charts stacked', 'minmax(0, 1fr)', '0.5fr 8px 0.5fr', 1],
      ['four', 'Four charts', '0.5fr 8px 0.5fr', '0.5fr 8px 0.5fr', 4],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name: buttonName }))
      expect(grid).toHaveAttribute('data-layout', layout)
      expect(panes).toHaveStyle({
        gridTemplateColumns: columns,
        gridTemplateRows: rows,
      })
      expect(screen.getAllByRole('separator')).toHaveLength(separatorCount)
      expect(screen.getByRole('button', { name: buttonName })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    }
  })

  it('broadcasts crosshair time only to visible sibling panels and clears it on leave', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns" syncCrosshair>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
        <WorkspacePanel initial="ALT" />
      </TradingChartGrid>,
    )
    fireEvent.pointerMove(
      screen.getByRole('button', { name: 'Publish UTC time 200' }),
    )
    expect(screen.getByTestId('synced-time-DEMO')).toHaveTextContent('none')
    expect(screen.getByTestId('synced-time-ACME')).toHaveTextContent('200')
    expect(screen.getByTestId('synced-time-ALT')).toHaveTextContent('none')
    fireEvent.pointerLeave(
      screen.getByRole('button', { name: 'Publish UTC time 200' }),
    )
    expect(screen.getByTestId('synced-time-ACME')).toHaveTextContent('none')
  })

  it('keeps crosshair broadcasts disabled by default', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns">
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
      </TradingChartGrid>,
    )
    fireEvent.pointerMove(
      screen.getByRole('button', { name: 'Publish UTC time 200' }),
    )
    expect(screen.getByTestId('synced-time-ACME')).toHaveTextContent('none')
  })

  it('does not broadcast crosshair time to panels hidden by focus mode', () => {
    const { container } = render(
      <TradingChartGrid defaultLayout="four" syncCrosshair>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
        <WorkspacePanel initial="ALT" />
        <WorkspacePanel initial="FOURTH" />
      </TradingChartGrid>,
    )
    const panels = container.querySelectorAll('.tc-chart-grid__panel')
    fireEvent.click(
      panels[3]!.querySelector('button[aria-label="Focus chart"]')!,
    )
    fireEvent.pointerMove(
      screen.getByRole('button', { name: 'Publish UTC time 400' }),
    )
    expect(panels[0]).toHaveAttribute('data-visible', 'false')
    expect(panels[1]).toHaveAttribute('data-visible', 'false')
    expect(panels[2]).toHaveAttribute('data-visible', 'false')
    expect(screen.getByTestId('synced-time-DEMO')).toHaveTextContent('none')
    expect(screen.getByTestId('synced-time-ACME')).toHaveTextContent('none')
    expect(screen.getByTestId('synced-time-ALT')).toHaveTextContent('none')
  })

  it('broadcasts interval requests only to visible siblings without rebroadcast', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns" syncInterval>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
        <WorkspacePanel initial="ALT" />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Publish interval from DEMO' }),
    )
    expect(screen.getByTestId('interval-DEMO')).toHaveTextContent('5m')
    expect(screen.getByTestId('interval-ACME')).toHaveTextContent('1h')
    expect(screen.getByTestId('interval-ALT')).toHaveTextContent('5m')
    expect(
      screen.getByRole('group', { name: 'Trading chart grid' }),
    ).toHaveAttribute('data-layout', 'twoColumns')
  })

  it('keeps interval synchronization disabled by default', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns">
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Publish interval from DEMO' }),
    )
    expect(screen.getByTestId('interval-ACME')).toHaveTextContent('5m')
  })

  it('broadcasts a selected symbol only to visible eligible siblings', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns" syncSymbol>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
        <WorkspacePanel initial="HIDDEN" />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Publish symbol from DEMO' }),
    )
    expect(screen.getByTestId('symbol-DEMO')).toHaveTextContent('ALT')
    expect(screen.getByTestId('symbol-ACME')).toHaveTextContent('ALT')
    expect(screen.getByTestId('symbol-HIDDEN')).toHaveTextContent('HIDDEN')
  })

  it('keeps symbol synchronization disabled by default', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns">
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Publish symbol from DEMO' }),
    )
    expect(screen.getByTestId('symbol-DEMO')).toHaveTextContent('ALT')
    expect(screen.getByTestId('symbol-ACME')).toHaveTextContent('ACME')
  })

  it('broadcasts synchronized time ranges only to visible siblings', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns" syncTimeScale>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
        <WorkspacePanel initial="ALT" />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Publish time range from DEMO' }),
    )
    expect(screen.getByTestId('time-range-DEMO')).toHaveTextContent('none')
    expect(screen.getByTestId('time-range-ACME')).toHaveTextContent('100-200')
    expect(screen.getByTestId('time-range-ALT')).toHaveTextContent('none')
  })

  it('keeps time-range synchronization disabled by default', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns">
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Publish time range from DEMO' }),
    )
    expect(screen.getByTestId('time-range-ACME')).toHaveTextContent('none')
  })

  it('broadcasts manual price ranges only to visible panels with the same symbol', () => {
    render(
      <TradingChartGrid defaultLayout="four" syncPriceScale>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ALT" />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Publish price range from DEMO',
      })[0]!,
    )
    const demoRanges = screen.getAllByTestId('price-range-DEMO')
    expect(demoRanges[0]).toHaveTextContent('none')
    expect(demoRanges[1]).toHaveTextContent('10-20')
    expect(screen.getByTestId('price-range-ACME')).toHaveTextContent('none')
    expect(screen.getByTestId('price-range-ALT')).toHaveTextContent('none')
  })

  it('keeps manual price-scale sync disabled by default', () => {
    render(
      <TradingChartGrid defaultLayout="twoColumns">
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="DEMO" />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Publish price range from DEMO',
      })[0]!,
    )
    expect(screen.getAllByTestId('price-range-DEMO')[1]).toHaveTextContent(
      'none',
    )
  })

  it('does not send a manual price range to a hidden same-symbol panel', () => {
    const { container } = render(
      <TradingChartGrid defaultLayout="four" syncPriceScale>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ALT" />
      </TradingChartGrid>,
    )
    const panels = container.querySelectorAll('.tc-chart-grid__panel')
    fireEvent.click(
      panels[0]!.querySelector('button[aria-label="Focus chart"]')!,
    )
    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Publish price range from DEMO',
      })[0]!,
    )
    expect(screen.getAllByTestId('price-range-DEMO')[1]).toHaveTextContent(
      'none',
    )
  })

  it('reports controlled layout requests and waits for the prop update', () => {
    const onLayoutChange = vi.fn<(layout: TradingChartGridLayout) => void>()
    const { rerender } = render(
      <TradingChartGrid layout="single" onLayoutChange={onLayoutChange}>
        <div />
        <div />
      </TradingChartGrid>,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Two charts side by side' }),
    )
    expect(onLayoutChange).toHaveBeenCalledExactlyOnceWith('twoColumns')
    expect(
      screen.getByRole('group', { name: 'Trading chart grid' }),
    ).toHaveAttribute('data-layout', 'single')
    rerender(
      <TradingChartGrid layout="twoColumns" onLayoutChange={onLayoutChange}>
        <div />
        <div />
      </TradingChartGrid>,
    )
    expect(
      screen.getByRole('group', { name: 'Trading chart grid' }),
    ).toHaveAttribute('data-layout', 'twoColumns')
  })

  it('resizes split columns by pointer and clamps the minimum and maximum', () => {
    const { container } = render(
      <TradingChartGrid defaultLayout="twoColumns">
        <div />
        <div />
      </TradingChartGrid>,
    )
    const panes = container.querySelector('.tc-chart-grid__panes')!
    vi.spyOn(panes, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 600, 400),
    )
    const separator = screen.getByRole('separator', {
      name: 'Resize chart columns',
    })
    expect(separator).toHaveAttribute('aria-orientation', 'vertical')
    expect(separator).toHaveAttribute('aria-valuenow', '50')
    fireEvent.pointerDown(separator, {
      pointerId: 1,
      clientX: 300,
      clientY: 200,
    })
    fireEvent.pointerMove(separator, {
      pointerId: 1,
      clientX: 400,
      clientY: 200,
    })
    expect(separator).toHaveAttribute('aria-valuenow', '67')
    fireEvent.pointerMove(separator, {
      pointerId: 1,
      clientX: 0,
      clientY: 200,
    })
    expect(separator).toHaveAttribute('aria-valuenow', '20')
    fireEvent.pointerMove(separator, {
      pointerId: 1,
      clientX: 600,
      clientY: 200,
    })
    expect(separator).toHaveAttribute('aria-valuenow', '80')
    fireEvent.pointerUp(separator, { pointerId: 1 })
  })

  it('resizes rows by keyboard and shares independent ratios in four panels', () => {
    const { rerender } = render(
      <TradingChartGrid defaultLayout="twoRows">
        <div />
        <div />
      </TradingChartGrid>,
    )
    const rowSeparator = screen.getByRole('separator', {
      name: 'Resize chart rows',
    })
    expect(rowSeparator).toHaveAttribute('aria-orientation', 'horizontal')
    fireEvent.keyDown(rowSeparator, { key: 'ArrowDown' })
    expect(rowSeparator).toHaveAttribute('aria-valuenow', '55')
    fireEvent.keyDown(rowSeparator, { key: 'ArrowUp' })
    expect(rowSeparator).toHaveAttribute('aria-valuenow', '50')

    rerender(
      <TradingChartGrid layout="four">
        <div />
        <div />
        <div />
        <div />
      </TradingChartGrid>,
    )
    const topColumn = screen.getByRole('separator', {
      name: 'Resize top chart columns',
    })
    fireEvent.keyDown(topColumn, { key: 'ArrowRight' })
    expect(topColumn).toHaveAttribute('aria-valuenow', '55')
    expect(
      screen.getByRole('separator', { name: 'Resize bottom chart columns' }),
    ).toHaveAttribute('aria-valuenow', '55')
    const leftRow = screen.getByRole('separator', {
      name: 'Resize left chart rows',
    })
    fireEvent.keyDown(leftRow, { key: 'ArrowDown' })
    expect(leftRow).toHaveAttribute('aria-valuenow', '55')
    expect(
      screen.getByRole('separator', { name: 'Resize right chart rows' }),
    ).toHaveAttribute('aria-valuenow', '55')
  })

  it('focuses a visible panel and restores the exact preset and split ratios', () => {
    const { container } = render(
      <TradingChartGrid defaultLayout="four">
        <Counter name="first" />
        <Counter name="second" />
        <Counter name="third" />
        <Counter name="fourth" />
      </TradingChartGrid>,
    )
    const topColumn = screen.getByRole('separator', {
      name: 'Resize top chart columns',
    })
    fireEvent.keyDown(topColumn, { key: 'ArrowRight' })
    const panels = container.querySelectorAll('.tc-chart-grid__panel')
    fireEvent.click(
      panels[1]!.querySelector('button[aria-label="Focus chart"]')!,
    )
    expect(panels[0]).toHaveAttribute('data-visible', 'false')
    expect(panels[1]).toHaveAttribute('data-visible', 'true')
    expect(panels[1]).toHaveAttribute('data-focused', 'true')
    expect(
      container.querySelectorAll('.tc-chart-grid__separator'),
    ).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'second 0' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Restore chart grid' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Restore chart grid' }))
    expect(
      screen.getByRole('group', { name: 'Trading chart grid' }),
    ).toHaveAttribute('data-layout', 'four')
    expect(panels[0]).toHaveAttribute('data-visible', 'true')
    expect(panels[1]).toHaveAttribute('data-visible', 'true')
    expect(container.querySelector('.tc-chart-grid__panes')).toHaveStyle({
      gridTemplateColumns: '0.55fr 8px 0.45fr',
      gridTemplateRows: '0.5fr 8px 0.5fr',
    })
    expect(
      container.querySelectorAll('.tc-chart-grid__separator'),
    ).toHaveLength(4)
  })

  it('exits panel focus when a different preset is selected', () => {
    const { container } = render(
      <TradingChartGrid defaultLayout="four">
        <div />
        <div />
        <div />
        <div />
      </TradingChartGrid>,
    )
    const panels = container.querySelectorAll('.tc-chart-grid__panel')
    fireEvent.click(
      panels[2]!.querySelector('button[aria-label="Focus chart"]')!,
    )
    expect(panels[2]).toHaveAttribute('data-focused', 'true')
    fireEvent.click(
      screen.getByRole('button', { name: 'Two charts side by side' }),
    )
    expect(
      screen.getByRole('group', { name: 'Trading chart grid' }),
    ).toHaveAttribute('data-layout', 'twoColumns')
    expect(panels[0]).toHaveAttribute('data-visible', 'true')
    expect(panels[1]).toHaveAttribute('data-visible', 'true')
    expect(panels[2]).toHaveAttribute('data-visible', 'false')
    expect(
      container.querySelectorAll('.tc-chart-grid__separator'),
    ).toHaveLength(1)
  })

  it('preserves child chart state when presets hide and show panels', () => {
    const { container } = render(
      <TradingChartGrid defaultLayout="four">
        <Counter name="first" />
        <Counter name="second" />
        <Counter name="third" />
        <Counter name="fourth" />
      </TradingChartGrid>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'second 0' }))
    expect(screen.getByRole('button', { name: 'second 1' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Single chart' }))
    expect(container.textContent).toContain('second 1')
    expect(screen.queryByRole('button', { name: 'second 1' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Four charts' }))
    expect(screen.getByRole('button', { name: 'second 1' })).toBeInTheDocument()
  })

  it('saves and restores grid geometry and each registered panel configuration', async () => {
    const storage = memoryWorkspaceStorage()
    const { container } = render(
      <TradingChartGrid defaultLayout="twoColumns" gridLayoutStorage={storage}>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
      </TradingChartGrid>,
    )
    const save = await screen.findByRole('button', {
      name: 'Save chart grid layout',
    })
    await waitFor(() => expect(save).toBeEnabled())
    fireEvent.keyDown(
      screen.getByRole('separator', { name: 'Resize chart columns' }),
      {
        key: 'ArrowRight',
      },
    )
    fireEvent.click(save)
    fireEvent.change(screen.getByRole('textbox', { name: 'Workspace name' }), {
      target: { value: 'Research setup' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save workspace' }))
    await waitFor(async () => {
      expect(await storage.list()).toEqual([
        expect.objectContaining({ name: 'Research setup' }),
      ])
    })

    fireEvent.click(screen.getByRole('button', { name: 'Panel setting DEMO' }))
    fireEvent.click(screen.getByRole('button', { name: 'Panel setting ACME' }))
    fireEvent.click(screen.getByRole('button', { name: 'Two charts stacked' }))
    fireEvent.click(screen.getByRole('button', { name: 'Chart grid layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load workspace Research setup',
      }),
    )

    await waitFor(() => {
      expect(
        screen.getByRole('group', { name: 'Trading chart grid' }),
      ).toHaveAttribute('data-layout', 'twoColumns')
      expect(container.querySelector('.tc-chart-grid__panes')).toHaveStyle({
        gridTemplateColumns: '0.55fr 8px 0.45fr',
      })
      expect(
        screen.getByRole('button', { name: 'Panel setting DEMO' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Panel setting ACME' }),
      ).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart grid layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Delete workspace Research setup',
      }),
    )
    await waitFor(async () => expect(await storage.list()).toHaveLength(0))
  })

  it('rejects mismatched or unpreparable workspaces without partial changes', async () => {
    const storage = memoryWorkspaceStorage()
    await storage.save({
      id: 'bad-workspace',
      name: 'Bad restore',
      updatedAt: 1,
      content: JSON.stringify({
        schemaVersion: 1,
        layout: 'twoColumns',
        columnSplit: 0.6,
        rowSplit: 0.5,
        panels: [JSON.stringify('restored'), JSON.stringify('reject')],
      }),
    })
    render(
      <TradingChartGrid defaultLayout="twoRows" gridLayoutStorage={storage}>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
      </TradingChartGrid>,
    )
    const layoutsButton = screen.getByRole('button', {
      name: 'Chart grid layouts',
    })
    await waitFor(() => expect(layoutsButton).toBeEnabled())
    fireEvent.click(layoutsButton)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load workspace Bad restore' }),
    )
    await screen.findByRole('alert')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Panel could not restore.',
    )
    expect(
      screen.getByRole('group', { name: 'Trading chart grid' }),
    ).toHaveAttribute('data-layout', 'twoRows')
    expect(
      screen.getByRole('button', { name: 'Panel setting DEMO' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Panel setting ACME' }),
    ).toBeInTheDocument()
  })

  it('rejects a workspace with a panel count mismatch without changing the grid', async () => {
    const storage = memoryWorkspaceStorage()
    await storage.save({
      id: 'one-panel',
      name: 'One panel',
      updatedAt: 1,
      content: JSON.stringify({
        schemaVersion: 1,
        layout: 'single',
        columnSplit: 0.5,
        rowSplit: 0.5,
        panels: [JSON.stringify('saved')],
      }),
    })
    render(
      <TradingChartGrid defaultLayout="twoColumns" gridLayoutStorage={storage}>
        <WorkspacePanel initial="DEMO" />
        <WorkspacePanel initial="ACME" />
      </TradingChartGrid>,
    )
    const layoutsButton = screen.getByRole('button', {
      name: 'Chart grid layouts',
    })
    await waitFor(() => expect(layoutsButton).toBeEnabled())
    fireEvent.click(layoutsButton)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load workspace One panel' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('has 1 panels'),
    )
    expect(
      screen.getByRole('group', { name: 'Trading chart grid' }),
    ).toHaveAttribute('data-layout', 'twoColumns')
    expect(
      screen.getByRole('button', { name: 'Panel setting DEMO' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Panel setting ACME' }),
    ).toBeInTheDocument()
  })

  it('captures and restores actual TradingChart state for each grid panel', async () => {
    const storage = memoryWorkspaceStorage()
    const bars = [
      {
        time: 1_800_000_000_000,
        open: 10,
        high: 12,
        low: 9,
        close: 11,
        volume: 5,
      },
      {
        time: 1_800_003_600_000,
        open: 11,
        high: 13,
        low: 10,
        close: 12,
        volume: 6,
      },
    ]
    const { container } = render(
      <TradingChartGrid defaultLayout="twoColumns" gridLayoutStorage={storage}>
        <TradingChart data={bars} symbol="DEMO" />
        <TradingChart data={bars} symbol="ACME" />
      </TradingChartGrid>,
    )
    const save = await screen.findByRole('button', {
      name: 'Save chart grid layout',
    })
    await waitFor(() => expect(save).toBeEnabled())
    fireEvent.click(save)
    fireEvent.change(screen.getByRole('textbox', { name: 'Workspace name' }), {
      target: { value: 'Two instruments' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save workspace' }))
    await waitFor(async () => expect(await storage.list()).toHaveLength(1))

    const secondPanel = container.querySelectorAll<HTMLElement>(
      '.tc-chart-grid__panel',
    )[1]!
    fireEvent.click(
      within(secondPanel).getByRole('button', { name: 'Chart style: Candles' }),
    )
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Line' }))
    await waitFor(() =>
      expect(
        within(secondPanel).getByRole('button', { name: 'Chart style: Line' }),
      ).toBeInTheDocument(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart grid layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load workspace Two instruments',
      }),
    )
    await waitFor(() =>
      expect(
        within(secondPanel).getByRole('button', {
          name: 'Chart style: Candles',
        }),
      ).toBeInTheDocument(),
    )
  })

  it('persists drawing preferences independently in workspace panel layouts', async () => {
    const storage = memoryWorkspaceStorage()
    const demoDefaults = {
      trendLine: {
        color: '#1255aa',
        lineWidth: 2,
        lineStyle: 'dashed' as const,
      },
    }
    const acmeDefaults = {
      trendLine: {
        color: '#aa5522',
        lineWidth: 2,
        lineStyle: 'dotted' as const,
      },
    }
    const { container } = render(
      <TradingChartGrid defaultLayout="twoColumns" gridLayoutStorage={storage}>
        <StyleDefaultsWorkspacePanel
          symbol="DEMO"
          defaults={demoDefaults}
          magnetMode="strong"
          stayInDrawingMode
          lockAll
          hideAll={false}
        />
        <StyleDefaultsWorkspacePanel
          symbol="ACME"
          defaults={acmeDefaults}
          magnetMode="weak"
          stayInDrawingMode={false}
          lockAll={false}
          hideAll
        />
      </TradingChartGrid>,
    )
    const panels = Array.from(
      container.querySelectorAll<HTMLElement>('.tc-chart-grid__panel'),
    )
    const saveWorkspace = async (name: string, saveAsNew: boolean) => {
      fireEvent.click(
        screen.getByRole('button', { name: 'Save chart grid layout' }),
      )
      fireEvent.change(
        await screen.findByRole('textbox', { name: 'Workspace name' }),
        {
          target: { value: name },
        },
      )
      fireEvent.click(
        screen.getByRole('button', {
          name: saveAsNew ? 'Save as new' : 'Save workspace',
        }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Save chart grid layout' }),
        ).toBeNull(),
      )
    }
    const loadWorkspace = async (name: string) => {
      fireEvent.click(
        screen.getByRole('button', { name: 'Chart grid layouts' }),
      )
      fireEvent.click(
        await screen.findByRole('button', { name: `Load workspace ${name}` }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Chart grid layouts' }),
        ).toBeNull(),
      )
    }

    const save = await screen.findByRole('button', {
      name: 'Save chart grid layout',
    })
    await waitFor(() => expect(save).toBeEnabled())
    await saveWorkspace('Panel defaults', false)
    const saved = (await storage.get((await storage.list())[0]!.id))!
    const savedPanels = (JSON.parse(saved.content) as { panels: string[] })
      .panels
    expect(
      parseLayoutState(savedPanels[0]!).drawingStyleDefaults?.trendLine,
    ).toEqual(demoDefaults.trendLine)
    expect(
      parseLayoutState(savedPanels[1]!).drawingStyleDefaults?.trendLine,
    ).toEqual(acmeDefaults.trendLine)
    expect(parseLayoutState(savedPanels[0]!).magnetMode).toBe('strong')
    expect(parseLayoutState(savedPanels[1]!).magnetMode).toBe('weak')
    expect(parseLayoutState(savedPanels[0]!).stayInDrawingMode).toBe(true)
    expect(parseLayoutState(savedPanels[1]!).stayInDrawingMode).toBe(false)
    expect(parseLayoutState(savedPanels[0]!).lockAll).toBe(true)
    expect(parseLayoutState(savedPanels[0]!).hideAll).toBe(false)
    expect(parseLayoutState(savedPanels[1]!).lockAll).toBe(false)
    expect(parseLayoutState(savedPanels[1]!).hideAll).toBe(true)

    fireEvent.click(
      within(panels[0]!).getByRole('button', { name: 'Clear DEMO defaults' }),
    )
    fireEvent.click(
      within(panels[1]!).getByRole('button', { name: 'Clear ACME defaults' }),
    )
    fireEvent.click(
      within(panels[0]!).getByRole('button', { name: 'Set DEMO Magnet Off' }),
    )
    fireEvent.click(
      within(panels[1]!).getByRole('button', { name: 'Set ACME Magnet Off' }),
    )
    fireEvent.click(
      within(panels[0]!).getByRole('button', {
        name: 'Disable DEMO Stay in drawing mode',
      }),
    )
    fireEvent.click(
      within(panels[1]!).getByRole('button', {
        name: 'Disable ACME Stay in drawing mode',
      }),
    )
    fireEvent.click(
      within(panels[0]!).getByRole('button', {
        name: 'Clear DEMO global modes',
      }),
    )
    fireEvent.click(
      within(panels[1]!).getByRole('button', {
        name: 'Clear ACME global modes',
      }),
    )
    expect(screen.getByTestId('line-defaults-DEMO')).toHaveTextContent('{}')
    expect(screen.getByTestId('line-defaults-ACME')).toHaveTextContent('{}')
    expect(screen.getByTestId('magnet-mode-DEMO')).toHaveTextContent('off')
    expect(screen.getByTestId('magnet-mode-ACME')).toHaveTextContent('off')
    expect(screen.getByTestId('stay-mode-DEMO')).toHaveTextContent('false')
    expect(screen.getByTestId('stay-mode-ACME')).toHaveTextContent('false')
    expect(screen.getByTestId('lock-all-DEMO')).toHaveTextContent('false')
    expect(screen.getByTestId('hide-all-DEMO')).toHaveTextContent('false')
    expect(screen.getByTestId('lock-all-ACME')).toHaveTextContent('false')
    expect(screen.getByTestId('hide-all-ACME')).toHaveTextContent('false')
    await loadWorkspace('Panel defaults')
    await waitFor(() => {
      expect(screen.getByTestId('line-defaults-DEMO')).toHaveTextContent(
        JSON.stringify(demoDefaults),
      )
      expect(screen.getByTestId('line-defaults-ACME')).toHaveTextContent(
        JSON.stringify(acmeDefaults),
      )
      expect(screen.getByTestId('magnet-mode-DEMO')).toHaveTextContent('strong')
      expect(screen.getByTestId('magnet-mode-ACME')).toHaveTextContent('weak')
      expect(screen.getByTestId('stay-mode-DEMO')).toHaveTextContent('true')
      expect(screen.getByTestId('stay-mode-ACME')).toHaveTextContent('false')
      expect(screen.getByTestId('lock-all-DEMO')).toHaveTextContent('true')
      expect(screen.getByTestId('hide-all-DEMO')).toHaveTextContent('false')
      expect(screen.getByTestId('lock-all-ACME')).toHaveTextContent('false')
      expect(screen.getByTestId('hide-all-ACME')).toHaveTextContent('true')
    })
    await saveWorkspace('Panel defaults restored', true)
    const restored = (await storage.get((await storage.list())[1]!.id))!
    const restoredPanels = (
      JSON.parse(restored.content) as { panels: string[] }
    ).panels
    expect(
      parseLayoutState(restoredPanels[0]!).drawingStyleDefaults?.trendLine,
    ).toEqual(demoDefaults.trendLine)
    expect(
      parseLayoutState(restoredPanels[1]!).drawingStyleDefaults?.trendLine,
    ).toEqual(acmeDefaults.trendLine)
    expect(parseLayoutState(restoredPanels[0]!).magnetMode).toBe('strong')
    expect(parseLayoutState(restoredPanels[1]!).magnetMode).toBe('weak')
    expect(parseLayoutState(restoredPanels[0]!).stayInDrawingMode).toBe(true)
    expect(parseLayoutState(restoredPanels[1]!).stayInDrawingMode).toBe(false)
    expect(parseLayoutState(restoredPanels[0]!).lockAll).toBe(true)
    expect(parseLayoutState(restoredPanels[0]!).hideAll).toBe(false)
    expect(parseLayoutState(restoredPanels[1]!).lockAll).toBe(false)
    expect(parseLayoutState(restoredPanels[1]!).hideAll).toBe(true)
  })
})
