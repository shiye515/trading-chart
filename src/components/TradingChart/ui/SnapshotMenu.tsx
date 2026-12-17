import { useRef, useState, type ReactElement } from 'react'
import type { ThemeVariables } from '../theme.js'
import { SnapshotIcon } from '../icons.js'
import { Menu, MenuItem } from './Menu.js'
import { ToolbarButton } from './ToolbarButton.js'

export interface SnapshotMenuProps {
  canvasAvailable: boolean
  clipboardAvailable: boolean
  variables: ThemeVariables
  onDownload: () => void
  onCopy: () => void
}

/** Snapshot toolbar entry with local PNG download and clipboard actions. */
export function SnapshotMenu({
  canvasAvailable,
  clipboardAvailable,
  variables,
  onDownload,
  onCopy,
}: SnapshotMenuProps): ReactElement {
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <ToolbarButton
        ref={triggerRef}
        label="Snapshot"
        icon={<SnapshotIcon />}
        disabled={!canvasAvailable}
        unavailableHint="Canvas PNG export is not available in this browser."
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      />
      <Menu
        open={open}
        anchorRef={triggerRef}
        onClose={() => setOpen(false)}
        label="Snapshot options"
        variables={variables}
      >
        <MenuItem onSelect={onDownload}>Download image</MenuItem>
        <MenuItem
          disabled={!clipboardAvailable}
          unavailableHint="Image clipboard is not supported in this browser."
          onSelect={onCopy}
        >
          Copy image
        </MenuItem>
      </Menu>
    </>
  )
}
