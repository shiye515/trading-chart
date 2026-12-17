import { useRef, useState, type ReactElement } from 'react'
import type { ThemeVariables } from '../theme.js'
import type { SessionMode } from '../sessions.js'
import { Menu, MenuItem } from './Menu.js'
import { ToolbarButton } from './ToolbarButton.js'

export interface SessionMenuProps {
  enabled: boolean
  mode: SessionMode
  variables: ThemeVariables
  onSelect: (mode: SessionMode) => void
}

/** Regular filters source minutes; Extended exposes all supplied feed minutes. */
export function SessionMenu({
  enabled,
  mode,
  variables,
  onSelect,
}: SessionMenuProps): ReactElement {
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <ToolbarButton
        ref={triggerRef}
        label="Session"
        disabled={!enabled}
        aria-haspopup={enabled ? 'menu' : undefined}
        aria-expanded={enabled ? open : undefined}
        onClick={() => setOpen((previous) => !previous)}
      >
        {enabled ? (mode === 'regular' ? 'Regular' : 'Extended') : 'All hours'}
      </ToolbarButton>
      <Menu
        open={open && enabled}
        anchorRef={triggerRef}
        onClose={() => setOpen(false)}
        label="Session"
        variables={variables}
      >
        <MenuItem
          checked={mode === 'regular'}
          onSelect={() => onSelect('regular')}
        >
          Regular
        </MenuItem>
        <MenuItem
          checked={mode === 'extended'}
          onSelect={() => onSelect('extended')}
        >
          Extended
        </MenuItem>
      </Menu>
    </>
  )
}
