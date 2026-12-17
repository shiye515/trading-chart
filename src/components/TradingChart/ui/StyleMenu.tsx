import { useRef, useState, type ReactElement } from 'react'
import { ChartStyleIcon } from '../icons.js'
import { CHART_STYLES, type ChartStyle } from '../seriesStyles.js'
import type { ThemeVariables } from '../theme.js'
import { Menu, MenuItem } from './Menu.js'
import { ToolbarButton } from './ToolbarButton.js'

interface StyleMenuProps {
  chartStyle: ChartStyle
  onSelect: (style: ChartStyle) => void
  variables: ThemeVariables
}

export function StyleMenu({
  chartStyle,
  onSelect,
  variables,
}: StyleMenuProps): ReactElement {
  const anchorRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const current = CHART_STYLES.find(({ id }) => id === chartStyle)

  return (
    <>
      <ToolbarButton
        ref={anchorRef}
        label={`Chart style: ${current?.label ?? chartStyle}`}
        icon={<ChartStyleIcon chartStyle={chartStyle} />}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setOpen(true)
          }
        }}
      />
      <Menu
        open={open}
        anchorRef={anchorRef}
        onClose={() => setOpen(false)}
        label="Chart styles"
        variables={variables}
      >
        {CHART_STYLES.map(({ id, label }) => (
          <MenuItem
            key={id}
            checked={id === chartStyle}
            onSelect={() => onSelect(id)}
          >
            <ChartStyleIcon chartStyle={id} />
            {label}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
