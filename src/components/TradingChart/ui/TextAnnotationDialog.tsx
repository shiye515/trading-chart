import {
  useState,
  type FormEvent,
  type ReactElement,
  type RefObject,
} from 'react'
import type { ThemeVariables } from '../theme.js'
import { Dialog } from './Dialog.js'

export interface TextAnnotationDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  initialText?: string
  onClose: () => void
  onSave: (text: string) => void
}

/** Plain-text editor used when placing or updating a chart annotation. */
export function TextAnnotationDialog({
  open,
  triggerRef,
  variables,
  initialText = '',
  onClose,
  onSave,
}: TextAnnotationDialogProps): ReactElement | null {
  const [text, setText] = useState(initialText)
  if (!open) return null

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = text.trim()
    if (value) onSave(value)
  }

  return (
    <Dialog
      open
      title="Text annotation"
      triggerRef={triggerRef}
      onClose={onClose}
      className="tc-text-annotation-dialog"
      variables={variables}
    >
      <form
        className="tc-dialog__body tc-text-annotation-dialog__form"
        onSubmit={submit}
      >
        <label className="tc-dialog__field">
          <span>Text</span>
          <textarea
            autoFocus
            data-dialog-autofocus
            aria-label="Text annotation"
            className="tc-dialog__input tc-text-annotation-dialog__input"
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
          />
        </label>
        <div className="tc-text-annotation-dialog__actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={!text.trim()}>
            Save text
          </button>
        </div>
      </form>
    </Dialog>
  )
}
