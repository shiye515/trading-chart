import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DrawingTool } from '../drawings/types.js'
import { lightTheme, themeVariables } from '../theme.js'
import { DrawingToolMenu } from './DrawingToolMenu.js'

afterEach(cleanup)

describe('DrawingToolMenu', () => {
  it('filters hidden tools and renders nothing for an empty group', () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <DrawingToolMenu
        group="lines"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
        hiddenTools={[
          'trendLine',
          'arrowLine',
          'polyline',
          'curve',
          'doubleCurve',
          'horizontalLine',
          'horizontalRay',
          'verticalLine',
          'crossLine',
          'extendedLine',
        ]}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ray' }))
    expect(
      screen.getAllByRole('menuitemradio').map((item) => item.textContent),
    ).toEqual(['Ray'])
    rerender(
      <DrawingToolMenu
        group="lines"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
        hiddenTools={[
          'trendLine',
          'arrowLine',
          'polyline',
          'curve',
          'doubleCurve',
          'horizontalLine',
          'horizontalRay',
          'verticalLine',
          'crossLine',
          'extendedLine',
          'ray',
        ]}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Trend line' })).toBeNull()
  })

  it('lists radio line modes and returns the selected mode', async () => {
    const onSelect = vi.fn()
    render(
      <DrawingToolMenu
        group="lines"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Trend line' })
    fireEvent.click(trigger)
    await screen.findByRole('menu', { name: 'Line drawing tools' })
    expect(
      screen.getAllByRole('menuitemradio').map((item) => item.textContent),
    ).toEqual([
      'Trend line',
      'Arrow line',
      'Polyline',
      'Curve',
      'Double Curve',
      'Horizontal line',
      'Horizontal Ray',
      'Vertical line',
      'Cross line',
      'Extended line',
      'Ray',
    ])
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(
      'horizontalLine' satisfies DrawingTool,
    )
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(trigger)
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Horizontal Ray' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('horizontalRay')
    fireEvent.click(trigger)
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Vertical line' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('verticalLine')
    fireEvent.click(trigger)
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Cross line' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('crossLine')
    fireEvent.click(trigger)
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Extended line' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('extendedLine')
    fireEvent.click(trigger)
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Arrow line' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('arrowLine')
    fireEvent.click(trigger)
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Polyline' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('polyline')
    fireEvent.click(trigger)
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Curve' }))
    expect(onSelect).toHaveBeenLastCalledWith('curve')
    fireEvent.click(trigger)
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Double Curve' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('doubleCurve')
  })

  it('shows the active line mode and offers the rectangle shape', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <DrawingToolMenu
        group="lines"
        tool="ray"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Trend line' })
    expect(trigger).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trigger)
    expect(
      await screen.findByRole('menuitemradio', { name: 'Ray' }),
    ).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Ray' }))
    rerender(
      <DrawingToolMenu
        group="shapes"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
    expect(
      await screen.findByRole('menuitemradio', { name: 'Rectangle' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('menuitemradio').map((item) => item.textContent),
    ).toEqual([
      'Rectangle',
      'Ellipse',
      'Parallel Channel',
      'Gann Box',
      "Andrews' Pitchfork",
    ])
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Parallel Channel' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('parallelChannel')
    rerender(
      <DrawingToolMenu
        group="shapes"
        tool="parallelChannel"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Geometric shapes' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it("selects Andrews' Pitchfork from Geometric shapes", async () => {
    const onSelect = vi.fn()
    render(
      <DrawingToolMenu
        group="shapes"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: "Andrews' Pitchfork",
      }),
    )
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('pitchfork')
  })

  it('selects Gann Box from Geometric shapes', async () => {
    const onSelect = vi.fn()
    render(
      <DrawingToolMenu
        group="shapes"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Gann Box' }),
    )
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('gannBox')
  })

  it('opens from the keyboard using the shared menu behavior', async () => {
    render(
      <DrawingToolMenu
        group="lines"
        tool="cursor"
        onSelect={() => {}}
        variables={themeVariables(lightTheme)}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Trend line' })
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(
      await screen.findByRole('menu', { name: 'Line drawing tools' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(11)
  })

  it('offers pattern drawings in the Patterns group', async () => {
    const onSelect = vi.fn()
    render(
      <DrawingToolMenu
        group="patterns"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    await screen.findByRole('menu', { name: 'Pattern drawing tools' })
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Triangle pattern' }),
    )
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('trianglePattern')
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Head and Shoulders',
      }),
    )
    expect(onSelect).toHaveBeenNthCalledWith(2, 'headAndShouldersPattern')
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Double Top/Bottom pattern',
      }),
    )
    expect(onSelect).toHaveBeenNthCalledWith(3, 'doubleTopBottomPattern')
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Elliott Impulse Wave',
      }),
    )
    expect(onSelect).toHaveBeenNthCalledWith(4, 'elliottImpulseWave')
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Elliott Correction Wave',
      }),
    )
    expect(onSelect).toHaveBeenNthCalledWith(5, 'elliottCorrectionWave')
  })

  it('offers Text from the Annotation tools group and marks it active', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <DrawingToolMenu
        group="annotations"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Annotation tools' })
    fireEvent.click(trigger)
    const text = await screen.findByRole('menuitemradio', { name: 'Text' })
    expect(
      screen.getByRole('menuitemradio', { name: 'Brush' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitemradio', { name: 'Highlighter' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitemradio', { name: 'Callout' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitemradio', { name: 'Price Label' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitemradio', { name: 'Price Note' }),
    ).toBeInTheDocument()
    fireEvent.click(text)
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('text')

    rerender(
      <DrawingToolMenu
        group="annotations"
        tool="text"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Annotation tools' }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Brush' }))
    expect(onSelect).toHaveBeenLastCalledWith('brush')
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Highlighter' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('highlighter')
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Callout' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('callout')
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Price Label' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('priceLabel')
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Price Note' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('priceNote')
  })

  it('offers the four icon markers and tracks the selected marker', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <DrawingToolMenu
        group="icons"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Icons' })
    fireEvent.click(trigger)
    const menu = await screen.findByRole('menu', { name: 'Icon markers' })
    expect(
      within(menu)
        .getAllByRole('menuitemradio')
        .map((item) => item.textContent),
    ).toEqual(['Star', 'Flag', 'Circle', 'Arrow'])
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'Star' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('starMarker')

    rerender(
      <DrawingToolMenu
        group="icons"
        tool="starMarker"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    expect(trigger).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trigger)
    expect(
      await screen.findByRole('menuitemradio', { name: 'Star' }),
    ).toHaveAttribute('aria-checked', 'true')
  })

  it('offers Price range and Long/Short Position tools', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <DrawingToolMenu
        group="prediction"
        tool="cursor"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    const trigger = screen.getByRole('button', {
      name: 'Prediction and measurement tools',
    })
    fireEvent.click(trigger)
    const menu = await screen.findByRole('menu', {
      name: 'Prediction and measurement tools',
    })
    expect(
      within(menu)
        .getAllByRole('menuitemradio')
        .map((item) => item.textContent),
    ).toEqual([
      'Price range',
      'Date and Price Range',
      'Anchored VWAP',
      'Fixed Range Volume Profile',
      'Long position',
      'Short position',
    ])
    fireEvent.click(
      within(menu).getByRole('menuitemradio', { name: 'Date and Price Range' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('datePriceRange')
    rerender(
      <DrawingToolMenu
        group="prediction"
        tool="datePriceRange"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    expect(trigger).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trigger)
    expect(
      await screen.findByRole('menuitemradio', {
        name: 'Date and Price Range',
      }),
    ).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Anchored VWAP' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('anchoredVwap')
    rerender(
      <DrawingToolMenu
        group="prediction"
        tool="anchoredVwap"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    expect(trigger).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trigger)
    expect(
      await screen.findByRole('menuitemradio', { name: 'Anchored VWAP' }),
    ).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Long position' }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('longPosition')

    rerender(
      <DrawingToolMenu
        group="prediction"
        tool="shortPosition"
        onSelect={onSelect}
        variables={themeVariables(lightTheme)}
      />,
    )
    expect(trigger).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trigger)
    expect(
      await screen.findByRole('menuitemradio', { name: 'Short position' }),
    ).toHaveAttribute('aria-checked', 'true')
  })
})
