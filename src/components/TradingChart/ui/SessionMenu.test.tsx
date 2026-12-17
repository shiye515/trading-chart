import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lightTheme, themeVariables } from '../theme.js'
import { SessionMenu } from './SessionMenu.js'

afterEach(cleanup)

describe('SessionMenu', () => {
  it('selects Regular or Extended using radio menu semantics', async () => {
    const onSelect = vi.fn()
    render(
      <SessionMenu
        enabled
        mode="regular"
        variables={themeVariables(lightTheme)}
        onSelect={onSelect}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Session' })
    expect(trigger).toHaveTextContent('Regular')
    fireEvent.click(trigger)
    expect(
      await screen.findByRole('menu', { name: 'Session' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitemradio', { name: 'Regular' }),
    ).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Extended' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('extended')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('shows All hours and cannot open without a valid session', () => {
    render(
      <SessionMenu
        enabled={false}
        mode="regular"
        variables={themeVariables(lightTheme)}
        onSelect={() => {}}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Session' })
    expect(trigger).toHaveTextContent('All hours')
    expect(trigger).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(trigger)
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
