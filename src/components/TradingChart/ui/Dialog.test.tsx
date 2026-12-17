import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { StrictMode, createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Dialog } from './Dialog.js'

afterEach(cleanup)

describe('Dialog', () => {
  it('uses modal semantics and restores focus after Escape', async () => {
    const triggerRef = createRef<HTMLButtonElement>()
    const onClose = vi.fn()
    const view = render(
      <>
        <button ref={triggerRef}>Open</button>
        <Dialog open title="Settings" triggerRef={triggerRef} onClose={onClose}>
          <input aria-label="First field" />
          <button>Last field</button>
        </Dialog>
      </>,
    )
    const dialog = screen.getByRole('dialog', { name: 'Settings' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
    view.rerender(<button ref={triggerRef}>Open</button>)
    await Promise.resolve()
    expect(triggerRef.current).toHaveFocus()
  })

  it('prefers an explicitly auto-focused control over the close button', () => {
    const triggerRef = createRef<HTMLButtonElement>()
    render(
      <>
        <button ref={triggerRef}>Open</button>
        <Dialog open title="Search" triggerRef={triggerRef} onClose={() => {}}>
          <input autoFocus data-dialog-autofocus aria-label="Query" />
        </Dialog>
      </>,
    )
    expect(screen.getByRole('textbox', { name: 'Query' })).toHaveFocus()
  })

  it('keeps the requested focus when StrictMode replays dialog effects', async () => {
    const triggerRef = createRef<HTMLButtonElement>()
    render(
      <StrictMode>
        <button ref={triggerRef}>Open</button>
        <Dialog open title="Search" triggerRef={triggerRef} onClose={() => {}}>
          <input autoFocus data-dialog-autofocus aria-label="Query" />
        </Dialog>
      </StrictMode>,
    )
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Query' })).toHaveFocus(),
    )
  })

  it('traps Tab focus and closes from the labelled close button', () => {
    const triggerRef = createRef<HTMLButtonElement>()
    const onClose = vi.fn()
    render(
      <>
        <button ref={triggerRef}>Open</button>
        <Dialog open title="Search" triggerRef={triggerRef} onClose={onClose}>
          <input aria-label="Query" />
          <button>Result</button>
        </Dialog>
      </>,
    )
    expect(screen.getByRole('dialog', { name: 'Search' })).toHaveAttribute(
      'aria-modal',
      'true',
    )
    const close = screen.getByRole('button', { name: 'Close dialog' })
    screen.getByRole('button', { name: 'Result' }).focus()
    fireEvent.keyDown(close, { key: 'Tab' })
    expect(close).toHaveFocus()
    fireEvent.click(close)
    expect(onClose).toHaveBeenCalledOnce()
  })
})
