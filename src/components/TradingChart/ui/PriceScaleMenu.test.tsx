import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PRICE_SCALE } from '../scale.js'
import { lightTheme, themeVariables } from '../theme.js'
import { PriceScaleMenu, type PriceScaleMenuProps } from './PriceScaleMenu.js'

afterEach(cleanup)

function mount(overrides: Partial<PriceScaleMenuProps> = {}) {
  const props = {
    priceScale: DEFAULT_PRICE_SCALE,
    point: { x: 80, y: 100 },
    variables: themeVariables(lightTheme),
    canRelative: true,
    canLog: true,
    onOpen: vi.fn(),
    onClose: vi.fn(),
    onToggleAuto: vi.fn(),
    onInvert: vi.fn(),
    onMoveSide: vi.fn(),
    onModeChange: vi.fn(),
    ...overrides,
  }
  render(<PriceScaleMenu {...props} />)
  return props
}

describe('PriceScaleMenu', () => {
  it('focuses the selected mode even if both checkboxes are checked', () => {
    mount({
      priceScale: { ...DEFAULT_PRICE_SCALE, mode: 'log', inverted: true },
    })
    const menu = within(screen.getByRole('menu', { name: 'Price scale' }))
    expect(
      menu
        .getAllByRole('menuitemcheckbox', { checked: true })
        .map((item) => item.textContent),
    ).toEqual(['Auto scale', 'Invert scale'])
    expect(
      menu.getAllByRole('menuitemradio').map((item) => item.textContent),
    ).toEqual(['Regular', 'Percent', 'Indexed to 100', 'Logarithmic'])
    const selected = menu.getByRole('menuitemradio', { checked: true })
    expect(selected).toHaveAccessibleName('Logarithmic')
    expect(selected).toHaveFocus()
    expect(menu.getByRole('menuitem')).toHaveAccessibleName(
      'Move scale to left',
    )
  })

  it('supports Shift+F10 and Enter on the transparent axis button', () => {
    const { onOpen } = mount({ point: null })
    const button = screen.getByRole('button', { name: 'Price scale' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.keyDown(button, { key: 'F10' })
    expect(onOpen).not.toHaveBeenCalled()
    fireEvent.keyDown(button, { key: 'F10', shiftKey: true })
    fireEvent.keyDown(button, { key: 'Enter' })
    expect(onOpen).toHaveBeenCalledTimes(2)
  })

  it('skips unavailable modes and returns focus with Escape', () => {
    const { onModeChange, onClose } = mount({
      canLog: false,
      canRelative: false,
      priceScale: { ...DEFAULT_PRICE_SCALE, side: 'left' },
    })
    const menu = screen.getByRole('menu')
    for (const item of screen.getAllByRole('menuitemradio', {
      checked: false,
    })) {
      expect(item).toHaveAttribute('aria-disabled', 'true')
      fireEvent.click(item)
    }
    expect(onModeChange).not.toHaveBeenCalled()
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(
      screen.getByRole('menuitem', { name: 'Move scale to right' }),
    ).toHaveFocus()
    fireEvent.keyDown(menu, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Price scale' })).toHaveFocus()
  })

  it.each([
    ['Auto scale', 'onToggleAuto'],
    ['Invert scale', 'onInvert'],
    ['Move scale to left', 'onMoveSide'],
  ] as const)('dispatches %s and closes', (label, action) => {
    const props = mount()
    fireEvent.click(screen.getByText(label))
    expect(props[action]).toHaveBeenCalledOnce()
    expect(props.onClose).toHaveBeenCalledOnce()
  })

  it('reports the requested mode and reflects manual scaling', () => {
    const props = mount({
      priceScale: { ...DEFAULT_PRICE_SCALE, manualRange: { min: 10, max: 20 } },
    })
    expect(
      screen.getByRole('menuitemcheckbox', { name: 'Auto scale' }),
    ).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Indexed to 100' }),
    )
    expect(props.onModeChange).toHaveBeenCalledExactlyOnceWith('indexed100')
    expect(props.onClose).toHaveBeenCalledOnce()
  })
})
