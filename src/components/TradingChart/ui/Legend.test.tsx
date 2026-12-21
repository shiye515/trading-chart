import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Bar } from '../model.js'
import { lightTheme, themeVariables } from '../theme.js'
import { Legend, type LegendHandle, type LegendProps } from './Legend.js'

afterEach(cleanup)

const variables = themeVariables(lightTheme)

const bars: Bar[] = [
  {
    time: Date.UTC(2026, 0, 2, 10),
    open: 100,
    high: 112,
    low: 98,
    close: 110,
    volume: 300,
  },
  {
    time: Date.UTC(2026, 0, 2, 11),
    open: 110,
    high: 113,
    low: 104,
    close: 105,
    volume: 500,
  },
  {
    time: Date.UTC(2026, 0, 2, 12),
    open: 105,
    high: 109,
    low: 103,
    close: 108,
    volume: 200,
  },
]

const TITLE = 'AApple\u00b715m\u00b7NASDAQ'

const mount = (props: Partial<LegendProps> = {}) => {
  const ref = createRef<LegendHandle>()
  const onSelect = vi.fn()
  const view = render(
    <Legend
      ref={ref}
      bars={bars}
      symbol="aapl"
      description="Apple"
      exchange="NASDAQ"
      interval="15m"
      onIntervalSelect={onSelect}
      intervalDisabled={false}
      variables={variables}
      {...props}
    />,
  )
  const rows = () =>
    Array.from(view.container.querySelectorAll<HTMLElement>('.tc-legend__row'))
  return { ...view, ref, onSelect, rows }
}

describe('Legend', () => {
  it('uses the configured precision for OHLC and price change values', () => {
    const { rows } = mount({ pricePrecision: 0 })
    expect(rows()[0].textContent).toBe(`${TITLE}O105H109L103C108+3 (+2.86%)`)
  })

  it('accepts symbol-derived precision for raw prices and price differences', () => {
    const { rows } = mount({ pricePrecision: 4 })
    expect(rows()[0].textContent).toBe(
      `${TITLE}O105.0000H109.0000L103.0000C108.0000+3.0000 (+2.86%)`,
    )
  })

  it('shows the last bar and its change against the bar before', () => {
    const { rows } = mount()
    expect(rows()[0].textContent).toBe(
      `${TITLE}O105.00H109.00L103.00C108.00+3.00 (+2.86%)`,
    )
    expect(rows()[1].textContent).toBe('Volume200')
  })

  it('puts the first letter of the ticker in a round logo', () => {
    const { container } = mount()
    const logo = container.querySelector('.tc-legend__logo')
    expect(logo).toHaveTextContent('A')
    expect(logo).toHaveAttribute('aria-hidden', 'true')
  })

  it('shows the bar the chart engine points at', () => {
    const { ref, rows } = mount()
    act(() => ref.current?.update(bars[1], bars[0].close))
    expect(rows()[0].textContent).toBe(
      `${TITLE}O110.00H113.00L104.00C105.00\u22125.00 (\u22124.55%)`,
    )
    expect(rows()[1].textContent).toBe('Volume500')
  })

  it('goes back to the last bar when the engine clears the selection', () => {
    const { ref, rows } = mount()
    act(() => ref.current?.update(bars[0], null))
    expect(rows()[0].textContent).toContain('O100.00')
    act(() => ref.current?.update(null, null))
    expect(rows()[0].textContent).toContain('O105.00')
  })

  it('colours rising bars with the up colour and falling ones with the down colour', () => {
    const { ref, rows } = mount()
    expect(rows()[0]).toHaveAttribute('data-direction', 'up')
    expect(rows()[1]).toHaveAttribute('data-direction', 'up')
    act(() => ref.current?.update(bars[1], bars[0].close))
    expect(rows()[0]).toHaveAttribute('data-direction', 'down')
    expect(rows()[1]).toHaveAttribute('data-direction', 'down')
  })

  it('treats a bar that closed at its open as rising', () => {
    const flat: Bar = { ...bars[0], open: 100, close: 100 }
    const { rows } = mount({ bars: [bars[0], flat] })
    expect(rows()[0]).toHaveAttribute('data-direction', 'up')
  })

  it('shows a placeholder for a change without a bar to compare with', () => {
    const { rows } = mount({ bars: [bars[0]] })
    expect(rows()[0].textContent).toBe(
      `${TITLE}O100.00H112.00L98.00C110.00\u2205`,
    )
  })

  it('follows a new series on its own', () => {
    const { rerender, rows } = mount()
    rerender(
      <Legend
        bars={[bars[0]]}
        symbol="aapl"
        description="Apple"
        exchange="NASDAQ"
        interval="15m"
        onIntervalSelect={() => {}}
        intervalDisabled={false}
        variables={variables}
      />,
    )
    expect(rows()[0].textContent).toContain('O100.00')
  })

  it('formats volume compactly', () => {
    const { ref, rows } = mount()
    act(() => ref.current?.update({ ...bars[0], volume: 118_230 }, null))
    expect(rows()[1].textContent).toBe('Volume118.23K')
    act(() => ref.current?.update({ ...bars[0], volume: 2_500_000_000 }, null))
    expect(rows()[1].textContent).toBe('Volume2.50B')
  })

  it('shows placeholders without data', () => {
    const { rows } = mount({ bars: [] })
    expect(rows()[0].textContent).toBe(
      `${TITLE}O\u2205H\u2205L\u2205C\u2205\u2205`,
    )
    expect(rows()[1].textContent).toBe('Volume\u2205')
  })

  it('independently hides OHLC, change and volume fields without resetting values', () => {
    const { container, rerender } = mount({
      showOHLC: false,
      showChange: false,
      showVolume: false,
    })
    expect(
      container.querySelectorAll(
        '.tc-legend__field:not(.tc-legend__field--compact-close)',
      ),
    ).toHaveLength(0)
    expect(
      container.querySelector('.tc-legend__field--compact-close'),
    ).toHaveTextContent('C108.00')
    expect(container.querySelectorAll('.tc-legend__row')).toHaveLength(1)
    rerender(
      <Legend
        ref={createRef<LegendHandle>()}
        bars={bars}
        symbol="aapl"
        description="Apple"
        exchange="NASDAQ"
        interval="15m"
        onIntervalSelect={() => {}}
        intervalDisabled={false}
        variables={variables}
        showOHLC
        showChange
        showVolume={false}
      />,
    )
    expect(container.querySelectorAll('.tc-legend__field')).toHaveLength(4)
    expect(container.querySelectorAll('.tc-legend__row')).toHaveLength(1)
    expect(container).toHaveTextContent('C108.00')
  })

  it('marks touch tracking mode on the legend root', () => {
    const { container } = mount({ touchTracking: true })
    expect(container.querySelector('.tc-legend')).toHaveAttribute(
      'data-touch-tracking',
      'true',
    )
  })

  it('opens the interval menu from the title with the current interval checked', async () => {
    const { onSelect } = mount()
    const trigger = screen.getByRole('button', { name: 'Interval: 15 minutes' })
    expect(trigger).toHaveTextContent('15m')
    fireEvent.click(trigger)
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    expect(
      within(menu).getByRole('menuitemradio', { checked: true }),
    ).toHaveTextContent('15 minutes')
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '1 hour' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('1h')
  })

  it('marks the interval as unavailable on request', () => {
    mount({ intervalDisabled: true })
    const trigger = screen.getByRole('button', { name: 'Interval: 15 minutes' })
    expect(trigger).toHaveAttribute('aria-disabled', 'true')
    expect(trigger).toHaveAttribute('aria-description', 'not available yet')
  })
})
