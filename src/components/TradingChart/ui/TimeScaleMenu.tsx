import type { RefObject } from 'react'
import type { ThemeVariables } from '../theme.js'
import { Menu, MenuItem } from './Menu.js'

export interface TimeScaleMenuProps {
  anchorRef: RefObject<HTMLElement | null>
  point: { x: number; y: number } | null
  variables: ThemeVariables
  onClose: () => void
  onReset: () => void
  onGoToDate: () => void
}

/** Context actions for the chart's time scale on touch and keyboard input. */
export function TimeScaleMenu({
  anchorRef,
  point,
  variables,
  onClose,
  onReset,
  onGoToDate,
}: TimeScaleMenuProps) {
  return (
    <Menu
      open={point !== null}
      anchorRef={anchorRef}
      point={point}
      onClose={onClose}
      label="Time scale"
      variables={variables}
    >
      <MenuItem onSelect={onReset}>Reset chart view</MenuItem>
      <MenuItem onSelect={onGoToDate}>Go to date</MenuItem>
    </Menu>
  )
}
