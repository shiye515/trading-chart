import { useState, type RefObject } from 'react'
import type { ThemeVariables } from '../theme.js'
import type { IndicatorDefinition } from '../indicators/types.js'
import { Dialog } from './Dialog.js'

export interface IndicatorPickerDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  definitions: readonly IndicatorDefinition[]
  onClose: () => void
  onAdd: (definitionId: string) => void
}

export function IndicatorPickerDialog({
  open,
  triggerRef,
  variables,
  definitions,
  onClose,
  onAdd,
}: IndicatorPickerDialogProps) {
  const [query, setQuery] = useState('')
  const results = definitions.filter((definition) =>
    `${definition.name} ${definition.shortName} ${definition.id}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  return (
    <Dialog
      open={open}
      title="Indicators"
      triggerRef={triggerRef}
      onClose={onClose}
      variables={variables}
      className="tc-indicator-picker"
    >
      <div className="tc-dialog__body">
        <label className="tc-dialog__field">
          <span>Search indicators</span>
          <input
            autoFocus
            data-dialog-autofocus
            type="search"
            className="tc-dialog__input"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </label>
        {results.length === 0 && (
          <p className="tc-dialog__empty" role="status">
            {definitions.length === 0
              ? 'No indicators are available in this chart yet.'
              : 'No available indicators match this search.'}
          </p>
        )}
        {results.length > 0 && (
          <ul
            className="tc-indicator-picker__results"
            aria-label="Available indicators"
          >
            {results.map((definition) => (
              <li key={definition.id}>
                <button
                  type="button"
                  className="tc-indicator-picker__result"
                  aria-label={`${definition.name}, ${definition.pane === 'overlay' ? 'Overlay' : 'Separate pane'}`}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      event.currentTarget.click()
                    }
                  }}
                  onClick={() => onAdd(definition.id)}
                >
                  <span>{definition.name}</span>
                  <span>
                    {definition.pane === 'overlay'
                      ? 'Overlay'
                      : 'Separate pane'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
