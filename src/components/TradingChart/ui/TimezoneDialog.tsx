import { useMemo, useState, type ReactElement, type RefObject } from 'react'
import type { ThemeVariables } from '../theme.js'
import { timeZoneOptions, EXCHANGE_TIME_ZONE } from '../timeZones.js'
import { Dialog } from './Dialog.js'

export interface TimezoneDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  selected: string
  exchangeTimeZone?: string | null
  onClose: () => void
  onSelect: (timeZone: string) => void
}

/** Searchable picker for UTC, the active exchange zone, and IANA zones. */
export function TimezoneDialog({
  open,
  triggerRef,
  variables,
  selected,
  exchangeTimeZone,
  onClose,
  onSelect,
}: TimezoneDialogProps): ReactElement {
  const [query, setQuery] = useState('')
  const results = useMemo(
    () => timeZoneOptions(query, exchangeTimeZone),
    [query, exchangeTimeZone],
  )
  const labelFor = (zone: string) =>
    zone === EXCHANGE_TIME_ZONE
      ? `Exchange (${exchangeTimeZone ?? 'UTC fallback'})`
      : zone
  return (
    <Dialog
      open={open}
      title="Timezone"
      triggerRef={triggerRef}
      variables={variables}
      onClose={onClose}
      className="tc-timezone-dialog"
    >
      <div className="tc-dialog__body">
        <label className="tc-dialog__field">
          <span>Search time zones</span>
          <input
            autoFocus
            data-dialog-autofocus
            type="search"
            className="tc-dialog__input"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </label>
        {results.length === 0 ? (
          <p className="tc-dialog__empty" role="status">
            No matching time zones.
          </p>
        ) : (
          <ul className="tc-timezone-dialog__results" aria-label="Time zones">
            {results.map((zone) => (
              <li key={zone}>
                <button
                  type="button"
                  className="tc-timezone-dialog__option"
                  aria-pressed={selected === zone}
                  onClick={() => onSelect(zone)}
                >
                  {labelFor(zone)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
