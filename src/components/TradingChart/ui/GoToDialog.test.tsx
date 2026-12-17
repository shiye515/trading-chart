import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lightTheme, themeVariables } from '../theme.js'
import { GoToDialog, parseUtcDateTime } from './GoToDialog.js'

afterEach(cleanup)

describe('GoToDialog', () => {
  it('parses valid calendar values as UTC and rejects overflow', () => {
    expect(parseUtcDateTime('2024-02-29T23:59')).toBe(
      Date.UTC(2024, 1, 29, 23, 59),
    )
    expect(parseUtcDateTime('2024-02-30T10:00')).toBeNull()
    expect(parseUtcDateTime('invalid')).toBeNull()
  })

  it('submits the selected UTC timestamp and cancels without submitting', () => {
    const onSubmit = vi.fn(),
      onClose = vi.fn()
    const props = {
      open: true,
      triggerRef: createRef<HTMLElement>(),
      variables: themeVariables(lightTheme),
      onClose,
      onSubmit,
    }
    const { rerender } = render(<GoToDialog {...props} />)
    fireEvent.change(screen.getByLabelText('Date and time (UTC)'), {
      target: { value: '2024-02-29T23:59' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Go to' }))
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
      Date.UTC(2024, 1, 29, 23, 59),
    )
    rerender(<GoToDialog {...props} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
