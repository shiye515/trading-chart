import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PRICE_SCALE } from '../scale.js'
import { lightTheme, themeVariables } from '../theme.js'
import { SettingsDialog } from './SettingsDialog.js'

afterEach(cleanup)

const onShowVolumeChange = vi.fn()
const onInvert = vi.fn()
const onModeChange = vi.fn()
const onThemeChange = vi.fn()
const defaults = {
  open: true,
  triggerRef: createRef<HTMLElement>(),
  onClose: () => {},
  variables: themeVariables(lightTheme),
  symbol: 'DEMO',
  description: 'Demo',
  exchange: 'Synthetic',
  info: null,
  showOHLC: true,
  showChange: true,
  showVolume: true,
  onShowOHLCChange: () => {},
  onShowChangeChange: () => {},
  onShowVolumeChange,
  priceScale: DEFAULT_PRICE_SCALE,
  canLog: true,
  canRelative: true,
  onModeChange,
  onToggleAuto: () => {},
  onInvert,
  onMoveSide: () => {},
  theme: 'light' as const,
  onThemeChange,
}

describe('SettingsDialog', () => {
  it('offers the four accessible tabs and changes focus with arrow keys', () => {
    render(<SettingsDialog {...defaults} />)
    const first = screen.getByRole('tab', { name: 'Symbol' })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: 'Status line' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Status line')
  })

  it('opens on a requested tab and reports controlled tab changes', () => {
    const onActiveTabChange = vi.fn()
    const props = {
      ...defaults,
      activeTab: 'Appearance' as const,
      onActiveTabChange,
    }
    const { rerender } = render(<SettingsDialog {...props} />)
    expect(screen.getByRole('tab', { name: 'Appearance' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Status line' }))
    expect(onActiveTabChange).toHaveBeenCalledExactlyOnceWith('Status line')
    rerender(<SettingsDialog {...props} activeTab="Status line" />)
    expect(screen.getByRole('tab', { name: 'Status line' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('updates status-line, scale and appearance settings immediately', () => {
    render(<SettingsDialog {...defaults} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Status line' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show volume' }))
    expect(onShowVolumeChange).toHaveBeenCalledWith(false)
    fireEvent.click(screen.getByRole('tab', { name: 'Scales' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Invert scale' }))
    expect(onInvert).toHaveBeenCalledOnce()
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Price scale mode' }),
      { target: { value: 'log' } },
    )
    expect(onModeChange).toHaveBeenCalledWith('log')
    fireEvent.click(screen.getByRole('tab', { name: 'Appearance' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }))
    expect(onThemeChange).toHaveBeenCalledWith('dark')
  })
})
