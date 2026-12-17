import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
} from 'react'
import { INTERVAL_GROUPS, intervalLabel, type Interval } from '../intervals.js'
import type { ThemeVariables } from '../theme.js'
import { ChevronDownIcon, ChevronUpIcon } from '../icons.js'
import { Menu, MenuGroup, MenuItem } from './Menu.js'
import { NOT_AVAILABLE_YET, ToolbarButton } from './ToolbarButton.js'

export interface IntervalMenuProps {
  /** Interval shown as the current one. */
  interval: Interval
  onSelect: (interval: Interval) => void
  /** Disables the trigger; the menu cannot be opened. */
  disabled?: boolean
  /** `toolbar` renders a toolbar button, `legend` the small text button. */
  variant: 'toolbar' | 'legend'
  variables: ThemeVariables
}

/**
 * The interval button of the top toolbar or of the legend, together with the
 * menu it opens: every interval in three groups, the current one checked.
 */
export function IntervalMenu({
  interval,
  onSelect,
  disabled = false,
  variant,
  variables,
}: IntervalMenuProps): ReactElement {
  const anchorRef = useRef<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const toggle = () => {
    if (!disabled) setOpen((value) => !value)
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
    }
  }

  const menuProps = { open, anchorRef, onClose: close } as const
  const items = INTERVAL_GROUPS.map((group) => (
    <MenuGroup key={group.heading} label={group.heading}>
      {group.items.map((item) => (
        <MenuItem
          key={item.id}
          checked={item.id === interval}
          onSelect={() => onSelect(item.id)}
        >
          {item.label}
        </MenuItem>
      ))}
    </MenuGroup>
  ))

  if (variant === 'legend') {
    return (
      <>
        <button
          ref={anchorRef}
          type="button"
          className="tc-legend__interval tc-tip"
          data-tooltip="Change interval"
          aria-description={disabled ? NOT_AVAILABLE_YET : undefined}
          aria-label={`Interval: ${intervalLabel(interval)}`}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          onClick={toggle}
          onKeyDown={onKeyDown}
        >
          {interval}
        </button>
        <Menu {...menuProps} label="Interval" variables={variables}>
          {items}
        </Menu>
      </>
    )
  }

  return (
    <>
      <ToolbarButton
        ref={anchorRef}
        label={intervalLabel(interval)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={onKeyDown}
      >
        {interval}
        <span className="tc-btn__icon" aria-hidden="true">
          {open ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </span>
      </ToolbarButton>
      <Menu {...menuProps} label="Interval" variables={variables}>
        {items}
      </Menu>
    </>
  )
}
