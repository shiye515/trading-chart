import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { createRef } from 'react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Datafeed } from '../datafeed.js'
import type { IndicatorTemplateStorage } from '../indicatorTemplates.js'
import { lightTheme, themeVariables } from '../theme.js'
import type { FullscreenController } from '../useFullscreen.js'
import { TopToolbar } from './TopToolbar.js'

afterEach(cleanup)

const controller = (
  overrides: Partial<FullscreenController> = {},
): FullscreenController => ({
  supported: true,
  isFullscreen: false,
  toggle: () => {},
  ...overrides,
})

const defaults = {
  symbol: 'AAPL',
  onSymbolSelect: () => {},
  onCompareSelect: () => {},
  settingsRef: createRef<HTMLButtonElement>(),
  saveLayoutRef: createRef<HTMLButtonElement>(),
  chartLayoutsRef: createRef<HTMLButtonElement>(),
  quickSearchRef: createRef<HTMLButtonElement>(),
  layoutStorageAvailable: false,
  snapshotAvailable: false,
  clipboardImageAvailable: false,
  onSnapshotDownload: () => {},
  onSnapshotCopy: () => {},
  activeDialog: null,
  onDialogChange: () => {},
  onQuickSearchOpen: () => {},
  interval: '1h',
  onIntervalSelect: () => {},
  intervalDisabled: false,
  chartStyle: 'candles',
  onChartStyleSelect: () => {},
  indicatorDefinitions: [],
  onAddIndicator: () => {},
  indicatorTemplateStorage: null,
  indicatorConfigs: [],
  onApplyIndicatorTemplate: () => {},
  variables: themeVariables(lightTheme),
  fullscreen: controller(),
  canUndo: false,
  canRedo: false,
  onUndo: () => {},
  onRedo: () => {},
} as const

const Harness = ({
  fullscreen = controller(),
}: {
  fullscreen?: FullscreenController
}) => {
  const [activeDialog, onDialogChange] =
    useState<import('./TopToolbar.js').ChartDialogId>(null)
  return (
    <TopToolbar
      {...defaults}
      fullscreen={fullscreen}
      activeDialog={activeDialog}
      onDialogChange={onDialogChange}
    />
  )
}
const mount = (fullscreen = controller()) =>
  render(<Harness fullscreen={fullscreen} />)

const LEFT = [
  'Symbol search',
  'Compare',
  '1 hour',
  'Chart style: Candles',
  'Indicators',
  'Indicator templates',
  'Undo',
  'Redo',
]
const RIGHT = [
  'Save chart layout',
  'Chart layouts',
  'Quick search',
  'Settings',
  'Enter full screen',
  'Snapshot',
]

describe('TopToolbar', () => {
  it('renders eight buttons on the left and six on the right', () => {
    const { container } = mount()
    const groups = container.querySelectorAll('.tc-toolbar__group')
    expect(groups).toHaveLength(2)
    expect(
      within(groups[0] as HTMLElement)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(LEFT)
    expect(
      within(groups[1] as HTMLElement)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(RIGHT)
    expect(groups[0]).toHaveClass('tc-toolbar__group--start')
    expect(groups[1]).toHaveClass('tc-toolbar__group--end')
  })

  it('shows the ticker on the first button', () => {
    mount()
    expect(
      screen.getByRole('button', { name: 'Symbol search' }),
    ).toHaveTextContent('AAPL')
  })

  it('opens layout workflows only when storage is available', () => {
    const onDialogChange = vi.fn()
    render(
      <TopToolbar
        {...defaults}
        layoutStorageAvailable
        onDialogChange={onDialogChange}
      />,
    )
    const save = screen.getByRole('button', { name: 'Save chart layout' })
    const layouts = screen.getByRole('button', { name: 'Chart layouts' })
    expect(save).not.toHaveAttribute('aria-disabled', 'true')
    expect(layouts).not.toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(save)
    fireEvent.click(layouts)
    expect(onDialogChange).toHaveBeenNthCalledWith(1, 'saveLayout')
    expect(onDialogChange).toHaveBeenNthCalledWith(2, 'chartLayouts')
  })

  it('enables and opens Indicator templates only when template storage is available', () => {
    const storage: IndicatorTemplateStorage = {
      list: async () => [],
      get: async () => null,
      save: async () => {},
      delete: async () => {},
    }
    const onDialogChange = vi.fn()
    render(
      <TopToolbar
        {...defaults}
        indicatorTemplateStorage={storage}
        onDialogChange={onDialogChange}
      />,
    )
    const button = screen.getByRole('button', { name: 'Indicator templates' })
    expect(button).not.toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    fireEvent.click(button)
    expect(onDialogChange).toHaveBeenCalledExactlyOnceWith('indicatorTemplates')
  })

  it('opens Quick search and preserves its return-focus target', () => {
    const onQuickSearchOpen = vi.fn()
    const quickSearchRef = createRef<HTMLButtonElement>()
    render(
      <TopToolbar
        {...defaults}
        quickSearchRef={quickSearchRef}
        onQuickSearchOpen={onQuickSearchOpen}
      />,
    )
    const button = screen.getByRole('button', { name: 'Quick search' })
    expect(button).not.toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    fireEvent.click(button)
    expect(onQuickSearchOpen).toHaveBeenCalledExactlyOnceWith(button)
    expect(quickSearchRef.current).toBe(button)
  })

  it('opens an explanatory search dialog without a datafeed', () => {
    mount()
    fireEvent.click(screen.getByRole('button', { name: 'Symbol search' }))
    expect(
      screen.getByRole('dialog', { name: 'Symbol search' }),
    ).toHaveTextContent('requires a connected datafeed')
  })

  it('reports Settings activation and forwards its button ref', () => {
    const onDialogChange = vi.fn()
    const settingsRef = createRef<HTMLButtonElement>()
    render(
      <TopToolbar
        {...defaults}
        onDialogChange={onDialogChange}
        settingsRef={settingsRef}
      />,
    )
    const button = screen.getByRole('button', { name: 'Settings' })
    fireEvent.click(button)
    expect(onDialogChange).toHaveBeenCalledExactlyOnceWith('settings')
    expect(settingsRef.current).toBe(button)
  })

  it('enables search, settings, interval, style and fullscreen buttons', () => {
    mount()
    for (const name of [...LEFT, ...RIGHT]) {
      const disabled = ![
        'Symbol search',
        'Settings',
        'Quick search',
        'Indicators',
        '1 hour',
        'Chart style: Candles',
        'Enter full screen',
      ].includes(name)
      const button = screen.getByRole('button', { name })
      if (disabled) {
        expect(button).toHaveAttribute('aria-disabled', 'true')
      } else {
        expect(button).not.toHaveAttribute('aria-disabled')
      }
    }
  })

  it('opens Compare with a datafeed and announces expanded state', () => {
    const onDialogChange = vi.fn()
    const props = {
      ...defaults,
      datafeed: {} as Datafeed,
      onDialogChange,
    }
    const { rerender } = render(<TopToolbar {...props} />)
    const compare = screen.getByRole('button', { name: 'Compare' })
    expect(compare).not.toHaveAttribute('aria-disabled')
    expect(compare).toHaveAttribute('aria-haspopup', 'dialog')
    expect(compare).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(compare)
    expect(onDialogChange).toHaveBeenCalledExactlyOnceWith('compare')

    rerender(<TopToolbar {...props} activeDialog="compare" />)
    expect(compare).toHaveAttribute('aria-expanded', 'true')
  })

  it('enables and dispatches Undo/Redo only when history is available', () => {
    const onUndo = vi.fn()
    const onRedo = vi.fn()
    const { rerender } = render(
      <TopToolbar {...defaults} canUndo onUndo={onUndo} />,
    )
    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    expect(undo).not.toHaveAttribute('aria-disabled')
    expect(redo).toHaveAttribute('aria-disabled', 'true')
    expect(redo).toHaveAttribute('aria-description', 'Nothing to redo')
    fireEvent.click(undo)
    expect(onUndo).toHaveBeenCalledOnce()
    expect(onRedo).not.toHaveBeenCalled()

    rerender(<TopToolbar {...defaults} canRedo onRedo={onRedo} />)
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    const enabledRedo = screen.getByRole('button', { name: 'Redo' })
    expect(enabledRedo).not.toHaveAttribute('aria-disabled')
    fireEvent.click(enabledRedo)
    expect(onRedo).toHaveBeenCalledOnce()
  })

  it('separates the groups of buttons with a line', () => {
    const { container } = mount()
    const groups = container.querySelectorAll('.tc-toolbar__group')
    expect(groups[0].querySelectorAll('.tc-separator')).toHaveLength(1)
    expect(groups[1].querySelectorAll('.tc-separator')).toHaveLength(1)
  })

  it('switches the fullscreen tooltip with the state', () => {
    const { rerender } = mount(controller())
    expect(
      screen.getByRole('button', { name: 'Enter full screen' }),
    ).toHaveAttribute('data-tooltip', 'Enter full screen')
    rerender(
      <TopToolbar
        {...defaults}
        fullscreen={controller({ isFullscreen: true })}
      />,
    )
    const leave = screen.getByRole('button', { name: 'Exit full screen' })
    expect(leave).toHaveAttribute('data-tooltip', 'Exit full screen')
    expect(
      screen.queryByRole('button', { name: 'Enter full screen' }),
    ).toBeNull()
  })

  it('disables fullscreen where it is unsupported', () => {
    mount(controller({ supported: false }))
    const button = screen.getByRole('button', { name: 'Enter full screen' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAttribute('tabindex', '-1')
  })

  it('hands interval choices to the chart', async () => {
    const onIntervalSelect = vi.fn()
    render(<TopToolbar {...defaults} onIntervalSelect={onIntervalSelect} />)
    fireEvent.click(screen.getByRole('button', { name: '1 hour' }))
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '1 day' }))
    expect(onIntervalSelect).toHaveBeenCalledExactlyOnceWith('1D')
  })

  it('allows style changes even when intervals are disabled', () => {
    const onChartStyleSelect = vi.fn()
    render(
      <TopToolbar
        {...defaults}
        intervalDisabled
        onChartStyleSelect={onChartStyleSelect}
      />,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Chart style: Candles' }),
    )
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Area' }))
    expect(onChartStyleSelect).toHaveBeenCalledExactlyOnceWith('area')
  })

  it('keeps only the most recently opened menu visible', () => {
    mount()
    const interval = screen.getByRole('button', { name: '1 hour' })
    const style = screen.getByRole('button', { name: 'Chart style: Candles' })
    fireEvent.click(interval)
    fireEvent.click(style)
    expect(screen.getByRole('menu')).toHaveAccessibleName('Chart styles')
    fireEvent.click(interval)
    expect(screen.getByRole('menu')).toHaveAccessibleName('Interval')
  })

  it('requests fullscreen on request', () => {
    const toggle = vi.fn()
    mount(controller({ toggle }))
    fireEvent.click(screen.getByRole('button', { name: 'Enter full screen' }))
    expect(toggle).toHaveBeenCalledOnce()
  })
})
