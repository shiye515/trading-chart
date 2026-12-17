import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lightTheme, themeVariables } from '../theme.js'
import { TimezoneDialog } from './TimezoneDialog.js'

afterEach(cleanup)

describe('TimezoneDialog', () => {
  it('searches IANA zones and selects a result', () => {
    const onSelect = vi.fn()
    render(
      <TimezoneDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        selected="UTC"
        exchangeTimeZone="America/New_York"
        onClose={() => {}}
        onSelect={onSelect}
      />,
    )
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search time zones' }),
      {
        target: { value: 'Asia/Tokyo' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Asia/Tokyo' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('Asia/Tokyo')
  })

  it('includes UTC and Exchange and reports an empty result', () => {
    render(
      <TimezoneDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        selected="Exchange"
        exchangeTimeZone="America/New_York"
        onClose={() => {}}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'UTC' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Exchange (America/New_York)' }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search time zones' }),
      {
        target: { value: 'No/Such_Zone' },
      },
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'No matching time zones',
    )
  })
})
