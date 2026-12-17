import { useState, type FormEvent, type RefObject } from 'react'
import type { ThemeVariables } from '../theme.js'
import { Dialog } from './Dialog.js'

/** Parse a datetime-local value as an explicit UTC timestamp. */
export function parseUtcDateTime(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    value,
  )
  if (!match) return null
  const [, year, month, day, hour, minute, second = '0'] = match
  const time = Date.UTC(+year!, +month! - 1, +day!, +hour!, +minute!, +second!)
  if (!Number.isFinite(time)) return null
  const date = new Date(time)
  if (
    date.getUTCFullYear() !== +year! ||
    date.getUTCMonth() !== +month! - 1 ||
    date.getUTCDate() !== +day! ||
    date.getUTCHours() !== +hour! ||
    date.getUTCMinutes() !== +minute!
  )
    return null
  return time
}

export interface GoToDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  onClose: () => void
  onSubmit: (time: number) => void
  loading?: boolean
  message?: string | null
}

export function GoToDialog({
  open,
  triggerRef,
  variables,
  onClose,
  onSubmit,
  loading = false,
  message,
}: GoToDialogProps) {
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const time = parseUtcDateTime(value)
    if (time === null) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    onSubmit(time)
  }
  return (
    <Dialog
      open={open}
      title="Go to date"
      triggerRef={triggerRef}
      variables={variables}
      onClose={onClose}
      className="tc-go-to-dialog"
    >
      <form className="tc-dialog__body" onSubmit={submit}>
        <label className="tc-dialog__field" htmlFor="tc-go-to-time">
          <span>Date and time (UTC)</span>
          <input
            id="tc-go-to-time"
            className="tc-dialog__input"
            type="datetime-local"
            step="60"
            required
            autoFocus
            data-dialog-autofocus
            value={value}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? 'tc-go-to-error' : undefined}
            onChange={(event) => {
              setValue(event.currentTarget.value)
              setInvalid(false)
            }}
            onInput={(event) => {
              setValue(event.currentTarget.value)
              setInvalid(false)
            }}
          />
        </label>
        {invalid && (
          <p id="tc-go-to-error" role="alert">
            Enter a valid UTC date and time.
          </p>
        )}
        {message && <p role="alert">{message}</p>}
        {loading && <p role="status">Loading history…</p>}
        <div className="tc-dialog__actions">
          <button type="button" disabled={loading} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={loading}>
            Go to
          </button>
        </div>
      </form>
    </Dialog>
  )
}
