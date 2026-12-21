import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PRICE_SCALE } from '../scale.js'
import { lightTheme, themeVariables } from '../theme.js'
import { SettingsDialog } from './SettingsDialog.js'

afterEach(cleanup)

const onShowVolumeChange = vi.fn()
const onShowVolumeOverlayChange = vi.fn()
const onShowHorizontalGridChange = vi.fn()
const onShowVerticalGridChange = vi.fn()
const onShowLastPriceLineChange = vi.fn()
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
  showVolumeOverlay: true,
  showHorizontalGrid: true,
  showVerticalGrid: true,
  showLastPriceLine: true,
  onShowOHLCChange: () => {},
  onShowChangeChange: () => {},
  onShowVolumeChange,
  onShowVolumeOverlayChange,
  onShowHorizontalGridChange,
  onShowVerticalGridChange,
  onShowLastPriceLineChange,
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
  it('exposes the latest price line visibility setting under Scales', () => {
    render(<SettingsDialog {...defaults} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Scales' }))
    const checkbox = screen.getByRole('checkbox', {
      name: 'Show last price line',
    })
    expect(checkbox).toBeChecked()
    fireEvent.click(checkbox)
    expect(onShowLastPriceLineChange).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('controls horizontal and vertical grid visibility independently in Appearance', () => {
    render(<SettingsDialog {...defaults} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Appearance' }))
    const horizontal = screen.getByRole('checkbox', {
      name: 'Show horizontal grid lines',
    })
    const vertical = screen.getByRole('checkbox', {
      name: 'Show vertical grid lines',
    })
    expect(horizontal).toBeChecked()
    expect(vertical).toBeChecked()
    fireEvent.click(horizontal)
    expect(onShowHorizontalGridChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(onShowVerticalGridChange).not.toHaveBeenCalled()
  })

  it('exposes an independent main price-pane volume checkbox', () => {
    render(<SettingsDialog {...defaults} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Status line' }))
    const legendVolume = screen.getByRole('checkbox', { name: 'Show volume' })
    const plotVolume = screen.getByRole('checkbox', {
      name: 'Show volume bars in price plot',
    })
    expect(legendVolume).toBeChecked()
    expect(plotVolume).toBeChecked()
    fireEvent.click(plotVolume)
    expect(onShowVolumeOverlayChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(onShowVolumeChange).not.toHaveBeenCalled()
  })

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
