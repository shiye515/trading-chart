import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lightTheme, themeVariables } from '../theme.js'
import { SaveLayoutDialog } from './SaveLayoutDialog.js'

afterEach(cleanup)

function Harness({
  canOverwrite = false,
  initialName = '',
  onSave = vi.fn(async () => {}),
}: {
  canOverwrite?: boolean
  initialName?: string
  onSave?: (name: string, saveAsNew: boolean) => Promise<void>
}) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(true)
  return (
    <>
      <button ref={triggerRef} type="button">
        Open save dialog
      </button>
      <SaveLayoutDialog
        open={open}
        triggerRef={triggerRef}
        initialName={initialName}
        canOverwrite={canOverwrite}
        variables={themeVariables(lightTheme)}
        onClose={() => setOpen(false)}
        onSave={onSave}
      />
    </>
  )
}

describe('SaveLayoutDialog', () => {
  it('saves a trimmed layout name and closes after success', async () => {
    const onSave = vi.fn(async () => {})
    render(<Harness onSave={onSave} />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Layout name' }), {
      target: { value: '  Main view  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('Main view', false))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('supports overwriting the loaded layout or saving a new copy', async () => {
    const onSave = vi.fn(async () => {})
    render(<Harness canOverwrite initialName="Main view" onSave={onSave} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('Main view', false))

    cleanup()
    const saveAsNew = vi.fn(async () => {})
    render(<Harness canOverwrite initialName="Copy" onSave={saveAsNew} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save as new' }))
    await waitFor(() => expect(saveAsNew).toHaveBeenCalledWith('Copy', true))
  })

  it('rejects empty names and returns focus after cancel', async () => {
    const onSave = vi.fn(async () => {})
    render(<Harness onSave={onSave} />)
    const input = screen.getByRole('textbox', { name: 'Layout name' })
    expect(screen.getByRole('button', { name: 'Save layout' })).toBeDisabled()
    fireEvent.change(input, { target: { value: '   ' } })
    expect(screen.getByRole('button', { name: 'Save layout' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await act(async () => Promise.resolve())
    expect(
      screen.getByRole('button', { name: 'Open save dialog' }),
    ).toHaveFocus()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('keeps the dialog open and shows a storage error', async () => {
    const onSave = vi.fn(async () => {
      throw new Error('Storage quota exceeded')
    })
    render(<Harness onSave={onSave} />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Layout name' }), {
      target: { value: 'Main view' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Storage quota exceeded',
    )
    expect(
      screen.getByRole('dialog', { name: 'Save chart layout' }),
    ).toBeInTheDocument()
  })
})
