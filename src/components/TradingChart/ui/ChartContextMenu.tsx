import type { RefObject, ReactElement } from 'react'
import type { ThemeVariables } from '../theme.js'
import { Menu, MenuItem } from './Menu.js'

export interface ChartContextMenuProps {
  point: { x: number; y: number }
  anchorRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  hasDrawings: boolean
  hasChartData: boolean
  hasPriceAlerts: boolean
  canCreatePriceAlert: boolean
  hideAllDrawings: boolean
  onClose: () => void
  onResetView: () => void
  onExportData: () => void
  onAddPriceAlert: () => void
  onManagePriceAlerts: () => void
  onAddTextNote: () => void
  onOpenObjectTree: () => void
  onOpenSettings: () => void
  onToggleDrawingVisibility: () => void
  onRemoveAllDrawings: () => void
}

export function ChartContextMenu({
  point,
  anchorRef,
  variables,
  hasDrawings,
  hasChartData,
  hasPriceAlerts,
  canCreatePriceAlert,
  hideAllDrawings,
  onClose,
  onResetView,
  onExportData,
  onAddPriceAlert,
  onManagePriceAlerts,
  onAddTextNote,
  onOpenObjectTree,
  onOpenSettings,
  onToggleDrawingVisibility,
  onRemoveAllDrawings,
}: ChartContextMenuProps): ReactElement {
  return (
    <Menu
      label="Chart context menu"
      open
      point={point}
      anchorRef={anchorRef}
      onClose={onClose}
      variables={variables}
    >
      <MenuItem onSelect={onResetView}>Reset chart view</MenuItem>
      <MenuItem
        disabled={!hasChartData}
        unavailableHint="No chart data is loaded."
        onSelect={onExportData}
      >
        Export chart data
      </MenuItem>
      <MenuItem
        disabled={!canCreatePriceAlert}
        unavailableHint="Price alerts require loaded price data in the main plot."
        onSelect={onAddPriceAlert}
      >
        Add price alert
      </MenuItem>
      <MenuItem
        disabled={!hasPriceAlerts}
        unavailableHint="No price alerts are available."
        onSelect={onManagePriceAlerts}
      >
        Manage price alerts
      </MenuItem>
      <MenuItem onSelect={onAddTextNote}>Add text note</MenuItem>
      <MenuItem onSelect={onOpenObjectTree}>Object Tree</MenuItem>
      <MenuItem onSelect={onOpenSettings}>Settings</MenuItem>
      <MenuItem
        checkbox
        checked={hideAllDrawings}
        disabled={!hasDrawings}
        unavailableHint="No drawing objects are available."
        onSelect={onToggleDrawingVisibility}
      >
        Hide all drawings
      </MenuItem>
      <MenuItem
        disabled={!hasDrawings}
        unavailableHint="No drawing objects are available."
        onSelect={onRemoveAllDrawings}
      >
        Remove all drawings
      </MenuItem>
    </Menu>
  )
}
