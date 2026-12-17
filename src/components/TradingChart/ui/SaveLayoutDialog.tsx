import {
  useState,
  type FormEvent,
  type ReactElement,
  type RefObject,
} from 'react'
import type { ThemeVariables } from '../theme.js'
import { Dialog } from './Dialog.js'

export interface SaveLayoutDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  initialName?: string
  canOverwrite: boolean
  variables: ThemeVariables
  onClose: () => void
  onSave: (name: string, saveAsNew: boolean) => Promise<void>
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Could not save the chart layout.'
}

/** Accessible name-entry dialog for saving a chart layout. */
export function SaveLayoutDialog({
  open,
  triggerRef,
  initialName = '',
  canOverwrite,
  variables,
  onClose,
  onSave,
}: SaveLayoutDialogProps): ReactElement | null {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const save = async (saveAsNew: boolean) => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Enter a layout name.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSave(trimmed, saveAsNew)
      onClose()
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setSaving(false)
    }
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save(false)
  }

  return (
    <Dialog
      open={open}
      title="Save chart layout"
      triggerRef={triggerRef}
      onClose={onClose}
      className="tc-layout-dialog"
      variables={variables}
    >
      <form className="tc-layout-save" onSubmit={submit}>
        <label className="tc-layout-save__name">
          Layout name
          <input
            autoFocus
            data-dialog-autofocus
            autoComplete="off"
            aria-label="Layout name"
            value={name}
            onChange={(event) => {
              setName(event.currentTarget.value)
              setError(null)
            }}
          />
        </label>
        {error && (
          <p className="tc-layout-dialog__error" role="alert">
            {error}
          </p>
        )}
        <div className="tc-layout-dialog__actions">
          <button type="button" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          {canOverwrite && (
            <button
              type="button"
              onClick={() => void save(true)}
              disabled={saving || !name.trim()}
            >
              Save as new
            </button>
          )}
          <button type="submit" disabled={saving || !name.trim()}>
            {saving ? 'Saving…' : canOverwrite ? 'Save' : 'Save layout'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
