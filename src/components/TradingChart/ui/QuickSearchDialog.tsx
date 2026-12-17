import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react'
import type { ThemeVariables } from '../theme.js'
import {
  filterQuickSearchCommands,
  groupQuickSearchCommands,
  type QuickSearchCommand,
} from '../quickSearchCommands.js'
import { Dialog } from './Dialog.js'

export interface QuickSearchDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  commands: readonly QuickSearchCommand[]
  onClose: () => void
  onSelect: (command: QuickSearchCommand) => void
}

/** Local command search for implemented chart tools, settings and functions. */
export function QuickSearchDialog({
  open,
  triggerRef,
  variables,
  commands,
  onClose,
  onSelect,
}: QuickSearchDialogProps) {
  const inputId = useId()
  const resultsId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const filtered = filterQuickSearchCommands(commands, query)
  const groups = groupQuickSearchCommands(filtered)
  const optionIds = new Map(
    filtered.map((command, index) => [command.id, `${resultsId}-${index}`]),
  )
  const activeCommand = filtered[activeIndex]

  useLayoutEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!filtered.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (index + 1) % filtered.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => (index - 1 + filtered.length) % filtered.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (activeCommand) onSelect(activeCommand)
    }
  }

  return (
    <Dialog
      open={open}
      title="Quick search"
      triggerRef={triggerRef}
      onClose={onClose}
      className="tc-quick-search-dialog"
      variables={variables}
    >
      <div className="tc-dialog__body">
        <label className="tc-dialog__field" htmlFor={inputId}>
          <span>Search drawings, settings and functions</span>
          <input
            ref={inputRef}
            id={inputId}
            className="tc-dialog__input"
            type="search"
            autoFocus
            data-dialog-autofocus
            autoComplete="off"
            aria-label="Search drawings, settings and functions"
            aria-controls={resultsId}
            aria-activedescendant={
              activeCommand ? optionIds.get(activeCommand.id) : undefined
            }
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value)
              setActiveIndex(0)
            }}
            onKeyDown={onSearchKeyDown}
          />
        </label>
        {groups.length === 0 ? (
          <p className="tc-dialog__empty">No matching commands.</p>
        ) : (
          <div
            className="tc-quick-search__results"
            id={resultsId}
            role="listbox"
            aria-label="Quick search results"
          >
            {groups.map((group) => (
              <section
                className="tc-quick-search__group"
                key={group.category}
                role="group"
                aria-label={group.category}
              >
                <h3 className="tc-quick-search__heading">{group.category}</h3>
                {group.commands.map((command) => {
                  const index = filtered.findIndex(
                    (item) => item.id === command.id,
                  )
                  return (
                    <button
                      className="tc-quick-search__option"
                      id={optionIds.get(command.id)}
                      key={command.id}
                      type="button"
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => onSelect(command)}
                    >
                      {command.label}
                    </button>
                  )
                })}
              </section>
            ))}
          </div>
        )}
      </div>
    </Dialog>
  )
}
