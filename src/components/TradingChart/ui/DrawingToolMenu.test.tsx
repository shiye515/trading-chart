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
    ).toEqual(['Trend line', 'Horizontal line', 'Ray'])
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(
      'horizontalLine' satisfies DrawingTool,
    )
    expect(screen.queryByRole('menu')).toBeNull()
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
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(3)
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
})
