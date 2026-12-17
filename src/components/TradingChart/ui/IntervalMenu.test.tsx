import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { intervalLabel } from '../intervals.js'
import { lightTheme, themeVariables } from '../theme.js'
import { IntervalMenu, type IntervalMenuProps } from './IntervalMenu.js'

afterEach(cleanup)

const variables = themeVariables(lightTheme)
const IDS = [
  '1m',
  '3m',
  '5m',
  '15m',
  '30m',
  '45m',
  '1h',
  '2h',
  '3h',
  '4h',
  '1D',
  '1W',
  '1M',
  '3M',
  '6M',
  '12M',
] as const

const mount = (props: Partial<IntervalMenuProps> = {}) =>
  render(
    <IntervalMenu
      interval="1h"
      onSelect={() => {}}
      variant="toolbar"
      variables={variables}
      {...props}
    />,
  )

describe('IntervalMenu', () => {
  it('shows the short id on a toolbar button that announces a menu', () => {
    mount()
    const trigger = screen.getByRole('button', { name: '1 hour' })
    expect(trigger).toHaveTextContent(/^1h/)
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveAttribute('data-tooltip', '1 hour')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('renders a small text button in the legend variant', () => {
    mount({ variant: 'legend' })
    const trigger = screen.getByRole('button', { name: 'Interval: 1 hour' })
    expect(trigger).toHaveClass('tc-legend__interval')
    expect(trigger).toHaveTextContent('1h')
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('data-tooltip', 'Change interval')
  })

  it('opens sixteen intervals in three groups with the current one checked', async () => {
    mount()
    fireEvent.click(screen.getByRole('button', { name: '1 hour' }))
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    expect(
      within(menu)
        .getAllByRole('menuitemradio')
        .map((item) => item.textContent),
    ).toEqual(IDS.map((id) => intervalLabel(id)))
    expect(
      within(menu)
        .getAllByRole('group')
        .map((group) => group.getAttribute('aria-label')),
    ).toEqual(['Minutes', 'Hours', 'Days'])
    expect(
      within(menu).getByRole('menuitemradio', { checked: true }),
    ).toHaveTextContent('1 hour')
  })

  it('reports the chosen id and closes', async () => {
    const onSelect = vi.fn()
    mount({ onSelect })
    fireEvent.click(screen.getByRole('button', { name: '1 hour' }))
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    fireEvent.click(
      within(menu).getByRole('menuitemradio', { name: '5 minutes' }),
    )
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('5m')
    expect(screen.getByRole('button', { name: '1 hour' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('follows the interval prop', () => {
    const { rerender } = mount()
    rerender(
      <IntervalMenu
        interval="1W"
        onSelect={() => {}}
        variant="toolbar"
        variables={variables}
      />,
    )
    const trigger = screen.getByRole('button', { name: '1 week' })
    expect(trigger).toHaveTextContent(/^1W/)
  })

  it('opens from the arrow keys', async () => {
    mount()
    const trigger = screen.getByRole('button', { name: '1 hour' })
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    await screen.findByRole('menu', { name: 'Interval' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
  })

  it('flips its arrow while open', async () => {
    const { container } = mount()
    const paths = () =>
      Array.from(container.querySelectorAll('.tc-btn__icon svg path')).map(
        (path) => path.getAttribute('d'),
      )
    const closed = paths()
    fireEvent.click(screen.getByRole('button', { name: '1 hour' }))
    await screen.findByRole('menu', { name: 'Interval' })
    expect(paths()).not.toEqual(closed)
  })

  it('never opens while disabled', () => {
    const onSelect = vi.fn()
    mount({ disabled: true, onSelect })
    const trigger = screen.getByRole('button', { name: '1 hour' })
    expect(trigger).toHaveAttribute('aria-disabled', 'true')
    expect(trigger).toHaveAttribute('tabindex', '-1')
    fireEvent.click(trigger)
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(onSelect).not.toHaveBeenCalled()
  })
})
