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
  title?: string
  fieldLabel?: string
  saveLabel?: string
  allowEmpty?: boolean
  onClose: () => void
  onSave: (text: string) => void
}

/** Plain-text editor used when placing or updating a chart annotation. */
export function TextAnnotationDialog({
  open,
  triggerRef,
  variables,
  initialText = '',
  title = 'Text annotation',
  fieldLabel = 'Text',
  saveLabel = 'Save text',
  allowEmpty = false,
  onClose,
  onSave,
}: TextAnnotationDialogProps): ReactElement | null {
  const [text, setText] = useState(initialText)
  if (!open) return null

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = text.trim()
    if (value || allowEmpty) onSave(value)
  }

  return (
    <Dialog
      open
      title={title}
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
          <span>{fieldLabel}</span>
          <textarea
            autoFocus
            data-dialog-autofocus
            aria-label={title}
            className="tc-dialog__input tc-text-annotation-dialog__input"
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
          />
        </label>
        <div className="tc-text-annotation-dialog__actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={!allowEmpty && !text.trim()}>
            {saveLabel}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
