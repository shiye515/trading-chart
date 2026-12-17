import { useRef, type ReactElement } from 'react'
import type { PriceScaleState } from '../scale.js'
import type { ThemeVariables } from '../theme.js'
import { Menu, MenuItem } from './Menu.js'

export interface PriceScaleControls {
  priceScale: PriceScaleState
  canLog: boolean
  canRelative: boolean
  onModeChange: (mode: PriceScaleState['mode']) => void
  onToggleAuto: () => void
}

export interface PriceScaleMenuProps extends PriceScaleControls {
  variables: ThemeVariables
  onInvert: () => void
  onMoveSide: () => void
  point: { x: number; y: number } | null
  onClose: () => void
  onOpen: () => void
}

export function PriceScaleMenu({
  priceScale,
  canLog,
  canRelative,
  onModeChange,
  onToggleAuto,
  variables,
  onInvert,
  onMoveSide,
  point,
  onClose,
  onOpen,
}: PriceScaleMenuProps): ReactElement {
  const anchorRef = useRef<HTMLButtonElement>(null)
  const modes = [
    ['regular', 'Regular', true],
    ['percent', 'Percent', canRelative],
    ['indexed100', 'Indexed to 100', canRelative],
    ['log', 'Logarithmic', canLog],
  ] as const
  return (
    <>
      <button
        type="button"
        ref={anchorRef}
        className="tc-price-scale"
        data-side={priceScale.side}
        aria-label="Price scale"
        aria-haspopup="menu"
        aria-expanded={point !== null}
        data-tooltip="Price scale (Shift+F10)"
        aria-keyshortcuts="Shift+F10"
        onClick={onOpen}
        onKeyDown={(event) => {
          if (
            (event.shiftKey && event.key === 'F10') ||
            event.key === 'Enter'
          ) {
            event.preventDefault()
            onOpen()
          }
        }}
      />
      <Menu
        label="Price scale"
        open={point !== null}
        point={point}
        anchorRef={anchorRef}
        onClose={onClose}
        variables={variables}
      >
        <MenuItem
          checkbox
          checked={priceScale.manualRange === null}
          onSelect={onToggleAuto}
        >
          Auto scale
        </MenuItem>
        <MenuItem checkbox checked={priceScale.inverted} onSelect={onInvert}>
          Invert scale
        </MenuItem>
        {modes.map(([id, label, enabled]) => (
          <MenuItem
            key={id}
            checked={priceScale.mode === id}
            disabled={!enabled}
            onSelect={() => onModeChange(id)}
          >
            {label}
          </MenuItem>
        ))}
        <MenuItem onSelect={onMoveSide}>
          Move scale to {priceScale.side === 'right' ? 'left' : 'right'}
        </MenuItem>
      </Menu>
    </>
  )
}
