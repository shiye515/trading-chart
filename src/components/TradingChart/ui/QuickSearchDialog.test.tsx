import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { createRef, useState } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createQuickSearchCommands } from '../quickSearchCommands.js'
import { ensureStyles } from '../styles.js'
import { lightTheme, themeVariables } from '../theme.js'
import { QuickSearchDialog } from './QuickSearchDialog.js'

beforeAll(ensureStyles)
afterEach(cleanup)

const variables = themeVariables(lightTheme)
const commands = createQuickSearchCommands({
  hasDrawings: true,
  layoutStorage: true,
  fullscreen: true,
  snapshot: true,
  clipboardImage: true,
})

function Harness({ onSelect = vi.fn() }: { onSelect?: (id: string) => void }) {
  const triggerRef = createRef<HTMLButtonElement>()
  const [open, setOpen] = useState(true)
  return (
    <>
      <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
        Quick search trigger
      </button>
      <QuickSearchDialog
        open={open}
        triggerRef={triggerRef}
        variables={variables}
        commands={commands}
        onClose={() => setOpen(false)}
        onSelect={(command) => {
          onSelect(command.id)
          setOpen(false)
        }}
      />
    </>
  )
}

describe('QuickSearchDialog', () => {
  it('filters local commands into their category without a datafeed', () => {
    render(<Harness />)
    expect(
      screen.getByRole('dialog', { name: 'Quick search' }),
    ).toBeInTheDocument()
    const input = screen.getByRole('searchbox', {
      name: 'Search drawings, settings and functions',
    })
    expect(input).toHaveFocus()
    fireEvent.change(input, { target: { value: 'ray' } })
    const results = screen.getByRole('listbox', {
      name: 'Quick search results',
    })
    expect(
      within(results).getByRole('group', { name: 'Drawings' }),
    ).toHaveTextContent('Ray')
    expect(
      within(results).queryByRole('group', { name: 'UI settings' }),
    ).toBeNull()
    expect(
      within(results).queryByRole('group', { name: 'Functions' }),
    ).toBeNull()
    expect(
      within(results).getByRole('option', { name: 'Ray' }),
    ).toHaveAttribute('aria-selected', 'true')
  })

  it('dispatches the Fib alias as a drawing command', () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    fireEvent.change(
      screen.getByRole('searchbox', {
        name: 'Search drawings, settings and functions',
      }),
      { target: { value: 'fib' } },
    )
    fireEvent.click(
      screen.getByRole('option', { name: 'Fibonacci retracement' }),
    )
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(
      'drawing.fibonacciRetracement',
    )
    expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull()
  })

  it('moves the active result and dispatches it with Enter', () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    const input = screen.getByRole('searchbox', {
      name: 'Search drawings, settings and functions',
    })
    fireEvent.change(input, { target: { value: 'line' } })
    expect(screen.getByRole('option', { name: 'Trend line' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(
      screen.getByRole('option', { name: 'Horizontal line' }),
    ).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('drawing.horizontalLine')
    expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull()
  })

  it('routes a settings result to the selected tab request', () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    fireEvent.change(
      screen.getByRole('searchbox', {
        name: 'Search drawings, settings and functions',
      }),
      { target: { value: 'appearance' } },
    )
    fireEvent.click(screen.getByRole('option', { name: 'Appearance' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('settings.appearance')
  })

  it('shows an empty result state and returns focus on Escape', async () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Quick search trigger' })
    const input = screen.getByRole('searchbox', {
      name: 'Search drawings, settings and functions',
    })
    fireEvent.change(input, { target: { value: 'not-a-command' } })
    expect(screen.getByText('No matching commands.')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Quick search' }), {
      key: 'Escape',
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(document.activeElement).toBe(trigger)
  })
})
