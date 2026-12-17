import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PRICE_SCALE } from '../scale.js'
import { lightTheme, themeVariables } from '../theme.js'
import { BottomToolbar, type BottomToolbarProps } from './BottomToolbar.js'

afterEach(cleanup)

const mount = (props: Partial<BottomToolbarProps> = {}) =>
  render(
    <BottomToolbar
      activeRange={null}
      onRangeSelect={() => {}}
      rangesDisabled={false}
      priceScale={DEFAULT_PRICE_SCALE}
      canLog
      canRelative
      onModeChange={() => {}}
      onToggleAuto={() => {}}
      variables={themeVariables(lightTheme)}
      timezoneLabel="UTC"
      timezoneDialogOpen={false}
      onOpenTimezone={() => {}}
      sessionEnabled
      sessionMode="regular"
      onSessionModeChange={() => {}}
      goToRef={createRef<HTMLButtonElement>()}
      onOpenGoTo={() => {}}
      {...props}
    />,
  )

const RANGES: [string, string][] = [
  ['5y', '5 years in 1 week intervals'],
  ['1y', '1 year in 1 week intervals'],
  ['6m', '6 months in 2 hours intervals'],
  ['3m', '3 months in 1 hour intervals'],
  ['1m', '1 month in 30 minutes intervals'],
  ['5d', '5 days in 5 minutes intervals'],
  ['1d', '1 day in 1 minute intervals'],
]

describe('BottomToolbar', () => {
  it('opens the Go to action', () => {
    const onOpenGoTo = vi.fn()
    mount({ onOpenGoTo })
    fireEvent.click(screen.getByRole('button', { name: 'Go to' }))
    expect(onOpenGoTo).toHaveBeenCalledOnce()
  })

  it('lists the ranges, then Go to, and the scale switches on the right', () => {
    const { container } = mount()
    const buttons = within(container)
      .getAllByRole('button')
      .map((button) => button.textContent)
    expect(buttons).toEqual([
      '5y',
      '1y',
      '6m',
      '3m',
      '1m',
      '5d',
      '1d',
      '',
      'UTC',
      'Regular',
      '%',
      'log',
      'auto',
    ])
    expect(container.querySelectorAll('.tc-separator')).toHaveLength(2)
  })

  it('names each range by its span and interval in the tooltip', () => {
    mount()
    for (const [label, tooltip] of RANGES) {
      const tab = screen.getByRole('button', { name: tooltip })
      expect(tab).toHaveTextContent(label)
      expect(tab).toHaveAttribute('data-tooltip', tooltip)
    }
  })

  it('highlights the active range', () => {
    const { container } = mount({ activeRange: '1d' })
    const pressed = within(container).getAllByRole('button', { pressed: true })
    expect(pressed.map((button) => button.textContent)).toEqual(['1d', 'auto'])
  })

  it('keeps timezone and session controls available independently of range controls', () => {
    const onToggleAuto = vi.fn()
    const onModeChange = vi.fn()
    mount({ rangesDisabled: true, onToggleAuto, onModeChange })
    const auto = screen.getByRole('button', { name: 'Auto scale' })
    expect(auto).not.toHaveAttribute('aria-disabled')
    expect(auto).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(auto)
    expect(onToggleAuto).toHaveBeenCalledOnce()
    fireEvent.click(
      screen.getByRole('button', { name: 'Percent scale', pressed: false }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Log scale', pressed: false }),
    )
    expect(onModeChange.mock.calls).toEqual([['percent'], ['log']])
    expect(screen.getByRole('button', { name: 'Go to' })).not.toHaveAttribute(
      'aria-disabled',
    )
    expect(
      screen.getByRole('button', { name: 'Timezone' }),
    ).not.toHaveAttribute('aria-disabled')
    expect(screen.getByRole('button', { name: 'Session' })).not.toHaveAttribute(
      'aria-disabled',
    )
  })

  it('opens timezone selection and the Regular/Extended session menu', async () => {
    const onOpenTimezone = vi.fn()
    const onSessionModeChange = vi.fn()
    mount({ onOpenTimezone, onSessionModeChange })
    fireEvent.click(screen.getByRole('button', { name: 'Timezone' }))
    expect(onOpenTimezone).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Session' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Extended' }),
    )
    expect(onSessionModeChange).toHaveBeenCalledExactlyOnceWith('extended')
  })

  it.each(['percent', 'log'] as const)(
    'returns to regular when pressing the active %s switch',
    (mode) => {
      const onModeChange = vi.fn()
      mount({
        priceScale: {
          ...DEFAULT_PRICE_SCALE,
          mode,
          manualRange: { min: 10, max: 20 },
        },
        onModeChange,
      })
      const active = screen.getByRole('button', { pressed: true })
      expect(active).toHaveTextContent(mode === 'log' ? 'log' : '%')
      expect(
        screen.getByRole('button', { name: 'Auto scale' }),
      ).toHaveAttribute('aria-pressed', 'false')
      fireEvent.click(active)
      expect(onModeChange).toHaveBeenCalledExactlyOnceWith('regular')
    },
  )

  it('disables invalid modes and ignores clicks', () => {
    const onModeChange = vi.fn()
    mount({ canLog: false, canRelative: false, onModeChange })
    for (const name of ['Percent scale', 'Log scale']) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveAttribute('aria-disabled', 'true')
      expect(button).toHaveAttribute('tabindex', '-1')
      fireEvent.click(button)
    }
    expect(onModeChange).not.toHaveBeenCalled()
  })

  it('reports the chosen range', () => {
    const onRangeSelect = vi.fn()
    mount({ onRangeSelect })
    fireEvent.click(
      screen.getByRole('button', { name: '3 months in 1 hour intervals' }),
    )
    expect(onRangeSelect).toHaveBeenCalledExactlyOnceWith('3m')
  })

  it('ignores range presses while disabled', () => {
    const onRangeSelect = vi.fn()
    mount({ onRangeSelect, rangesDisabled: true })
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    expect(tab).toHaveAttribute('aria-disabled', 'true')
    expect(tab).toHaveAttribute('tabindex', '-1')
    fireEvent.click(tab)
    expect(onRangeSelect).not.toHaveBeenCalled()
  })
})
