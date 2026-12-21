import { useRef, useState, type ReactElement } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { ThemeVariables } from '../theme.js'
import { lightTheme, themeVariables } from '../theme.js'
import { ChartContextMenu } from './ChartContextMenu.js'

const variables: ThemeVariables = themeVariables(lightTheme)

function mountMenu(
  hasDrawings: boolean,
  hideAllDrawings = false,
  hasChartData = true,
) {
  const actions = {
    reset: vi.fn(),
    exportData: vi.fn(),
    text: vi.fn(),
    objectTree: vi.fn(),
    settings: vi.fn(),
    addPriceAlert: vi.fn(),
    managePriceAlerts: vi.fn(),
    toggle: vi.fn(),
    remove: vi.fn(),
  }
  function Harness(): ReactElement {
    const [open, setOpen] = useState(true)
    const anchorRef = useRef<HTMLButtonElement>(null)
    return (
      <>
        <button ref={anchorRef}>Chart focus</button>
        {open && (
          <ChartContextMenu
            point={{ x: 120, y: 80 }}
            anchorRef={anchorRef}
            variables={variables}
            hasDrawings={hasDrawings}
            hasChartData={hasChartData}
            hasPriceAlerts={true}
            canCreatePriceAlert={hasChartData}
            hideAllDrawings={hideAllDrawings}
            onClose={() => setOpen(false)}
            onResetView={actions.reset}
            onExportData={actions.exportData}
            onAddPriceAlert={actions.addPriceAlert}
            onManagePriceAlerts={actions.managePriceAlerts}
            onAddTextNote={actions.text}
            onOpenObjectTree={actions.objectTree}
            onOpenSettings={actions.settings}
            onToggleDrawingVisibility={actions.toggle}
            onRemoveAllDrawings={actions.remove}
          />
        )}
      </>
    )
  }
  render(<Harness />)
  return actions
}

it('offers supported chart actions and returns focus after selection', () => {
  const actions = mountMenu(true)
  const menu = screen.getByRole('menu', { name: 'Chart context menu' })
  expect(menu).toBeInTheDocument()
  expect(
    screen.getByRole('menuitem', { name: 'Add text note' }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('menuitem', { name: 'Add price alert' }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('menuitem', { name: 'Manage price alerts' }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('menuitem', { name: 'Object Tree' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('menuitem', { name: 'Settings' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('menuitem', { name: 'Reset chart view' }))
  expect(actions.reset).toHaveBeenCalledOnce()
  expect(screen.queryByRole('menu', { name: 'Chart context menu' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Chart focus' })).toHaveFocus()
})

it('disables drawing actions when no objects exist', () => {
  mountMenu(false)
  expect(
    screen.getByRole('menuitemcheckbox', { name: 'Hide all drawings' }),
  ).toHaveAttribute('aria-disabled', 'true')
  expect(
    screen.getByRole('menuitem', { name: 'Remove all drawings' }),
  ).toHaveAttribute('aria-disabled', 'true')
})

it('routes local price alert creation and management actions', () => {
  const creation = mountMenu(true)
  fireEvent.click(screen.getByRole('menuitem', { name: 'Add price alert' }))
  expect(creation.addPriceAlert).toHaveBeenCalledOnce()

  cleanup()
  const management = mountMenu(true)
  fireEvent.click(screen.getByRole('menuitem', { name: 'Manage price alerts' }))
  expect(management.managePriceAlerts).toHaveBeenCalledOnce()
})

it('exports chart data from the plot menu and disables it without bars', () => {
  const actions = mountMenu(true)
  fireEvent.click(screen.getByRole('menuitem', { name: 'Export chart data' }))
  expect(actions.exportData).toHaveBeenCalledOnce()

  mountMenu(false, false, false)
  expect(
    screen.getByRole('menuitem', { name: 'Add price alert' }),
  ).toHaveAttribute('aria-disabled', 'true')
  expect(
    screen.getByRole('menuitem', { name: 'Export chart data' }),
  ).toHaveAttribute('aria-disabled', 'true')
})

it('reflects the global hidden-drawings state in its checkbox', () => {
  render(<HarnessForVisibleDrawings />)
  expect(
    screen.getByRole('menuitemcheckbox', { name: 'Hide all drawings' }),
  ).toHaveAttribute('aria-checked', 'true')
})

function HarnessForVisibleDrawings(): ReactElement {
  const anchorRef = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button ref={anchorRef}>Other chart</button>
      <ChartContextMenu
        point={{ x: 240, y: 120 }}
        anchorRef={anchorRef}
        variables={variables}
        hasDrawings
        hasChartData
        hasPriceAlerts={false}
        canCreatePriceAlert
        hideAllDrawings
        onClose={() => {}}
        onResetView={() => {}}
        onExportData={() => {}}
        onAddPriceAlert={() => {}}
        onManagePriceAlerts={() => {}}
        onAddTextNote={() => {}}
        onOpenObjectTree={() => {}}
        onOpenSettings={() => {}}
        onToggleDrawingVisibility={() => {}}
        onRemoveAllDrawings={() => {}}
      />
    </>
  )
}
