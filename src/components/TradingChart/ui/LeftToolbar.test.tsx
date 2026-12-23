import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LeftToolbar } from './LeftToolbar.js'

afterEach(cleanup)

const TOOLS = [
  'Cursor',
  'Trend line',
  'Fibonacci retracement',
  'Fibonacci Fan',
  'Fibonacci Arcs',
  'Fibonacci Circles',
  'Fibonacci Spiral',
  'Fibonacci Wedge',
  'Gann Fan',
  'Fibonacci Channel',
  'Fibonacci Time Zones',
  'Trend-Based Fib Extension',
  'Patterns',
  'Prediction and measurement tools',
  'Geometric shapes',
  'Annotation tools',
  'Icons',
  'Measure',
  'Zoom in',
  'Magnet mode: Off',
  'Stay in drawing mode',
  'Lock all drawing tools',
  'Hide all drawing tools',
  'Remove all drawing tools',
  'Object tree',
]

describe('LeftToolbar', () => {
  it('lists the twenty-five tools in order and enables implemented controls', () => {
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onOpenObjectTree={() => {}}
      />,
    )
    const group = screen.getByRole('group', { name: 'Drawing tools' })
    const buttons = within(group).getAllByRole('button')
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(
      TOOLS,
    )
    for (const index of [23]) {
      expect(buttons[index]).toHaveAttribute('aria-disabled', 'true')
      expect(buttons[index]).toHaveAttribute('tabindex', '-1')
      expect(buttons[index]).toHaveAttribute(
        'aria-description',
        'No drawing objects are available.',
      )
    }
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'true')
    for (const index of [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
      22,
    ])
      expect(buttons[index]).not.toHaveAttribute('aria-disabled')
    expect(buttons[24]).not.toHaveAttribute('aria-disabled')
  })

  it('enables clear-all and invokes it when drawing objects exist', () => {
    const onClearAll = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        hasDrawings
        onClearAll={onClearAll}
      />,
    )
    const clear = screen.getByRole('button', {
      name: 'Remove all drawing tools',
    })
    expect(clear).not.toHaveAttribute('aria-disabled')
    fireEvent.click(clear)
    expect(onClearAll).toHaveBeenCalledOnce()
  })

  it('opens the Patterns menu and selects Triangle pattern', async () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    await screen.findByRole('menu', { name: 'Pattern drawing tools' })
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Triangle pattern' }),
    )
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('trianglePattern')
  })

  it('forwards activation of the object tree', () => {
    const onOpenObjectTree = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onOpenObjectTree={onOpenObjectTree}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(onOpenObjectTree).toHaveBeenCalledOnce()
  })

  it('opens Annotation tools and activates the Text tool', async () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    const menu = await screen.findByRole('menu', { name: 'Annotation tools' })
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'Text' }))
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('text')
  })

  it('opens Icons and activates the selected marker type', async () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Icons' }))
    const menu = await screen.findByRole('menu', { name: 'Icon markers' })
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'Arrow' }))
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('arrowMarker')
  })

  it('opens Geometric shapes and activates Parallel Channel', async () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
    const menu = await screen.findByRole('menu', {
      name: 'Shape drawing tools',
    })
    fireEvent.click(
      within(menu).getByRole('menuitemradio', { name: 'Parallel Channel' }),
    )
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('parallelChannel')
  })

  it('opens Extended line from the line tools menu', async () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    const menu = await screen.findByRole('menu', { name: 'Line drawing tools' })
    fireEvent.click(
      within(menu).getByRole('menuitemradio', { name: 'Extended line' }),
    )
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('extendedLine')
  })

  it('opens Vertical line from the line tools menu', async () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    const menu = await screen.findByRole('menu', { name: 'Line drawing tools' })
    fireEvent.click(
      within(menu).getByRole('menuitemradio', { name: 'Vertical line' }),
    )
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('verticalLine')
  })

  it('opens Horizontal Ray from the line tools menu', async () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    const menu = await screen.findByRole('menu', { name: 'Line drawing tools' })
    fireEvent.click(
      within(menu).getByRole('menuitemradio', { name: 'Horizontal Ray' }),
    )
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('horizontalRay')
  })

  it('opens Price range and Long/Short Position tools', async () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Prediction and measurement tools' }),
    )
    const menu = await screen.findByRole('menu', {
      name: 'Prediction and measurement tools',
    })
    fireEvent.click(
      within(menu).getByRole('menuitemradio', { name: 'Price range' }),
    )
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('priceRange')
    fireEvent.click(
      screen.getByRole('button', { name: 'Prediction and measurement tools' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Date and Price Range',
      }),
    )
    expect(onToolChange).toHaveBeenLastCalledWith('datePriceRange')
    fireEvent.click(
      screen.getByRole('button', { name: 'Prediction and measurement tools' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Anchored VWAP' }),
    )
    expect(onToolChange).toHaveBeenLastCalledWith('anchoredVwap')
    fireEvent.click(
      screen.getByRole('button', { name: 'Prediction and measurement tools' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Long position' }),
    )
    expect(onToolChange).toHaveBeenLastCalledWith('longPosition')
    fireEvent.click(
      screen.getByRole('button', { name: 'Prediction and measurement tools' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Short position' }),
    )
    expect(onToolChange).toHaveBeenLastCalledWith('shortPosition')
  })

  it('shows the selected Magnet mode and offers three accessible choices', async () => {
    const onMagnetModeChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="ray"
        magnetMode="weak"
        onMagnetModeChange={onMagnetModeChange}
      />,
    )
    expect(screen.getByRole('button', { name: 'Trend line' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const magnet = screen.getByRole('button', {
      name: 'Magnet mode: Weak Magnet',
    })
    expect(magnet).toHaveAttribute('aria-pressed', 'true')
    expect(magnet).toHaveAttribute('aria-haspopup', 'menu')
    fireEvent.click(magnet)
    expect(
      await screen.findByRole('menu', { name: 'Magnet mode' }),
    ).toBeVisible()
    expect(
      screen.getByRole('menuitemradio', { name: 'Weak Magnet' }),
    ).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Strong Magnet' }),
    )
    expect(onMagnetModeChange).toHaveBeenCalledExactlyOnceWith('strong')
    expect(screen.getByRole('button', { name: 'Cursor' })).not.toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('opens the Magnet mode menu from the keyboard and returns focus after selection', async () => {
    const onMagnetModeChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        magnetMode="off"
        onMagnetModeChange={onMagnetModeChange}
      />,
    )
    const button = screen.getByRole('button', { name: 'Magnet mode: Off' })
    fireEvent.keyDown(button, { key: 'ArrowDown' })
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Off' }))
    expect(onMagnetModeChange).toHaveBeenCalledExactlyOnceWith('off')
    expect(document.activeElement).toBe(button)
  })

  it('toggles Measure mode and reports its active state', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const measure = screen.getByRole('button', { name: 'Measure' })
    expect(measure).not.toHaveAttribute('aria-disabled')
    fireEvent.click(measure)
    expect(onToolChange).toHaveBeenLastCalledWith('measure')

    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="measure"
        onToolChange={onToolChange}
      />,
    )
    expect(screen.getByRole('button', { name: 'Measure' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Measure' }))
    expect(onToolChange).toHaveBeenLastCalledWith('cursor')
  })

  it('toggles Zoom in mode and reports its active state', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const zoom = screen.getByRole('button', { name: 'Zoom in' })
    expect(zoom).not.toHaveAttribute('aria-disabled')
    fireEvent.click(zoom)
    expect(onToolChange).toHaveBeenLastCalledWith('zoomIn')

    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="zoomIn"
        onToolChange={onToolChange}
      />,
    )
    expect(screen.getByRole('button', { name: 'Zoom in' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(onToolChange).toHaveBeenLastCalledWith('cursor')
  })

  it('activates Fibonacci retracement without creating an object', () => {
    const onToolChange = vi.fn()
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    )
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciRetracement')
  })

  it('marks the Fibonacci retracement tool active when selected', () => {
    render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciRetracement"
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Fibonacci Fan and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const fan = screen.getByRole('button', { name: 'Fibonacci Fan' })
    fireEvent.click(fan)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciFan')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciFan"
        onToolChange={onToolChange}
      />,
    )
    expect(fan).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Fibonacci Arcs and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const arcs = screen.getByRole('button', { name: 'Fibonacci Arcs' })
    fireEvent.click(arcs)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciArcs')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciArcs"
        onToolChange={onToolChange}
      />,
    )
    expect(arcs).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Fibonacci Circles and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const circles = screen.getByRole('button', { name: 'Fibonacci Circles' })
    fireEvent.click(circles)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciCircles')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciCircles"
        onToolChange={onToolChange}
      />,
    )
    expect(circles).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Fibonacci Spiral and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const spiral = screen.getByRole('button', { name: 'Fibonacci Spiral' })
    fireEvent.click(spiral)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciSpiral')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciSpiral"
        onToolChange={onToolChange}
      />,
    )
    expect(spiral).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Fibonacci Wedge and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const wedge = screen.getByRole('button', { name: 'Fibonacci Wedge' })
    fireEvent.click(wedge)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciWedge')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciWedge"
        onToolChange={onToolChange}
      />,
    )
    expect(wedge).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Gann Fan and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const fan = screen.getByRole('button', { name: 'Gann Fan' })
    fireEvent.click(fan)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('gannFan')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="gannFan"
        onToolChange={onToolChange}
      />,
    )
    expect(fan).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Fibonacci Channel and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const channel = screen.getByRole('button', { name: 'Fibonacci Channel' })
    fireEvent.click(channel)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciChannel')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciChannel"
        onToolChange={onToolChange}
      />,
    )
    expect(channel).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Fibonacci Time Zones and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const zones = screen.getByRole('button', { name: 'Fibonacci Time Zones' })
    fireEvent.click(zones)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciTimeZones')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciTimeZones"
        onToolChange={onToolChange}
      />,
    )
    expect(zones).toHaveAttribute('aria-pressed', 'true')
  })

  it('activates Trend-Based Fib Extension and marks it active', () => {
    const onToolChange = vi.fn()
    const { rerender } = render(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        onToolChange={onToolChange}
      />,
    )
    const extension = screen.getByRole('button', {
      name: 'Trend-Based Fib Extension',
    })
    fireEvent.click(extension)
    expect(onToolChange).toHaveBeenCalledExactlyOnceWith('fibonacciExtension')
    rerender(
      <LeftToolbar
        hidden={false}
        onToggleHidden={() => {}}
        tool="fibonacciExtension"
        onToolChange={onToolChange}
      />,
    )
    expect(extension).toHaveAttribute('aria-pressed', 'true')
  })

  it('arranges the tools in five groups separated by lines', () => {
    const { container } = render(
      <LeftToolbar hidden={false} onToggleHidden={() => {}} />,
    )
    const groups = Array.from(container.querySelectorAll('.tc-left-group'))
    expect(
      groups.map((group) => group.querySelectorAll('button').length),
    ).toEqual([17, 2, 4, 1, 1])
    expect(groups[4]).toHaveClass('tc-left-group--last')
    expect(container.querySelectorAll('.tc-separator--row')).toHaveLength(4)
  })

  it('offers a collapse button that hides the toolbar', () => {
    const onToggleHidden = vi.fn()
    const { container, rerender } = render(
      <LeftToolbar hidden={false} onToggleHidden={onToggleHidden} />,
    )
    const collapse = screen.getByRole('button', {
      name: 'Hide drawing toolbar',
    })
    expect(collapse).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(collapse)
    expect(onToggleHidden).toHaveBeenCalledOnce()

    rerender(<LeftToolbar hidden onToggleHidden={onToggleHidden} />)
    expect(screen.queryByRole('group', { name: 'Drawing tools' })).toBeNull()
    expect(container.querySelector('.tc-chart__left')).toBeNull()
    const expand = screen.getByRole('button', { name: 'Show drawing toolbar' })
    expect(expand).toHaveAttribute('aria-expanded', 'false')
    expect(expand).not.toHaveAttribute('aria-disabled')
    fireEvent.click(expand)
    expect(onToggleHidden).toHaveBeenCalledTimes(2)
  })
})
