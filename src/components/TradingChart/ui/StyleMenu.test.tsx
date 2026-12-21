import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CHART_STYLES } from '../seriesStyles.js'
import { lightTheme, themeVariables } from '../theme.js'
import { StyleMenu } from './StyleMenu.js'

afterEach(cleanup)

const variables = themeVariables(lightTheme)

describe('StyleMenu', () => {
  it('lists every style in order and focuses the only checked item', () => {
    render(
      <StyleMenu
        chartStyle="candles"
        variables={variables}
        onSelect={vi.fn()}
      />,
    )
    const button = screen.getByRole('button', { name: 'Chart style: Candles' })
    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const menu = within(screen.getByRole('menu', { name: 'Chart styles' }))
    const items = menu.getAllByRole('menuitemradio')
    expect(items).toHaveLength(18)
    expect(items.map((item) => item.textContent)).toEqual(
      CHART_STYLES.map((style) => style.label),
    )
    expect(
      new Set(items.map((item) => item.querySelector('svg')?.outerHTML)).size,
    ).toBe(18)
    const checked = menu.getByRole('menuitemradio', { checked: true })
    expect(checked).toHaveAccessibleName('Candles')
    expect(checked).toHaveFocus()
    expect(checked.querySelector('svg')).toEqual(button.querySelector('svg'))
  })

  it('returns focus on keyboard selection and waits for the updated prop', () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <StyleMenu chartStyle="line" variables={variables} onSelect={onSelect} />,
    )
    const button = screen.getByRole('button', { name: 'Chart style: Line' })
    fireEvent.keyDown(button, { key: 'ArrowDown' })
    const line = screen.getByRole('menuitemradio', { name: 'Line' })
    expect(line).toHaveFocus()
    fireEvent.keyDown(line, { key: 'ArrowDown' })
    const markers = screen.getByRole('menuitemradio', {
      name: 'Line with markers',
    })
    expect(markers).toHaveFocus()
    fireEvent.keyDown(markers, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('lineWithMarkers')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAccessibleName('Chart style: Line')
    rerender(
      <StyleMenu
        chartStyle="lineWithMarkers"
        variables={variables}
        onSelect={onSelect}
      />,
    )
    expect(button).toHaveAccessibleName('Chart style: Line with markers')
    expect(button.querySelector('svg')).toEqual(markers.querySelector('svg'))
  })

  it('dismisses on Escape without selecting a style', () => {
    const onSelect = vi.fn()
    render(
      <StyleMenu chartStyle="bars" variables={variables} onSelect={onSelect} />,
    )
    const button = screen.getByRole('button', { name: 'Chart style: Bars' })
    fireEvent.keyDown(button, { key: 'ArrowUp' })
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.queryByRole('menu')).toBeNull()
    expect(button).toHaveFocus()
  })
})
