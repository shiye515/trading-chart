import type { ReactElement, ReactNode, RefObject } from 'react'
import type { DrawingTool } from '../drawings/types.js'
import type { ThemeVariables } from '../theme.js'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CursorIcon,
  FibonacciIcon,
  FibonacciExtensionIcon,
  HideIcon,
  LockIcon,
  MagnetIcon,
  MeasureIcon,
  ObjectTreeIcon,
  RemoveIcon,
  StayInDrawingIcon,
  ZoomInIcon,
} from '../icons.js'
import { lightTheme, themeVariables } from '../theme.js'
import { ToolbarButton } from './ToolbarButton.js'
import { DrawingToolMenu } from './DrawingToolMenu.js'

export interface LeftToolbarProps {
  /** Whether the toolbar is collapsed. */
  hidden: boolean
  onToggleHidden: () => void
  objectTreeRef?: RefObject<HTMLButtonElement | null>
  onOpenObjectTree?: () => void
  tool?: DrawingTool
  onToolChange?: (tool: DrawingTool) => void
  magnet?: boolean
  onMagnetChange?: () => void
  lockAll?: boolean
  onLockAllChange?: () => void
  hideAll?: boolean
  onHideAllChange?: () => void
  stayInDrawingMode?: boolean
  onStayInDrawingModeChange?: () => void
  hasDrawings?: boolean
  onClearAll?: () => void
  variables?: ThemeVariables
}

/** A group of drawing tools: its buttons, then a separator. */
function ToolGroup({
  children,
  last = false,
}: {
  children: ReactNode
  last?: boolean
}): ReactElement {
  return (
    <>
      <div
        className={last ? 'tc-left-group tc-left-group--last' : 'tc-left-group'}
      >
        {children}
      </div>
      {!last && (
        <span className="tc-separator tc-separator--row" aria-hidden="true" />
      )}
    </>
  )
}

/** Drawing tools, object controls, and the collapsible left toolbar. */
export function LeftToolbar({
  hidden,
  onToggleHidden,
  objectTreeRef,
  onOpenObjectTree,
  tool = 'cursor',
  onToolChange,
  magnet = false,
  onMagnetChange,
  lockAll = false,
  onLockAllChange,
  hideAll = false,
  onHideAllChange,
  stayInDrawingMode = false,
  onStayInDrawingModeChange,
  hasDrawings = false,
  onClearAll,
  variables,
}: LeftToolbarProps): ReactElement {
  const label = hidden ? 'Show drawing toolbar' : 'Hide drawing toolbar'
  const menuVariables = variables ?? themeVariables(lightTheme)
  return (
    <>
      {!hidden && (
        <div className="tc-chart__left" role="group" aria-label="Drawing tools">
          <ToolGroup>
            <ToolbarButton
              label="Cursor"
              icon={<CursorIcon />}
              active={tool === 'cursor'}
              onClick={() => onToolChange?.('cursor')}
            />
            <DrawingToolMenu
              group="lines"
              tool={tool}
              onSelect={(next) => onToolChange?.(next)}
              variables={menuVariables}
            />
            <ToolbarButton
              label="Fibonacci retracement"
              icon={<FibonacciIcon />}
              active={tool === 'fibonacciRetracement'}
              onClick={() => onToolChange?.('fibonacciRetracement')}
            />
            <ToolbarButton
              label="Fibonacci Fan"
              icon={<FibonacciIcon />}
              active={tool === 'fibonacciFan'}
              onClick={() => onToolChange?.('fibonacciFan')}
            />
            <ToolbarButton
              label="Fibonacci Time Zones"
              icon={<FibonacciIcon />}
              active={tool === 'fibonacciTimeZones'}
              onClick={() => onToolChange?.('fibonacciTimeZones')}
            />
            <ToolbarButton
              label="Trend-Based Fib Extension"
              icon={<FibonacciExtensionIcon />}
              active={tool === 'fibonacciExtension'}
              onClick={() => onToolChange?.('fibonacciExtension')}
            />
            <DrawingToolMenu
              group="patterns"
              tool={tool}
              onSelect={(next) => onToolChange?.(next)}
              variables={menuVariables}
            />
            <DrawingToolMenu
              group="prediction"
              tool={tool}
              onSelect={(next) => onToolChange?.(next)}
              variables={menuVariables}
            />
            <DrawingToolMenu
              group="shapes"
              tool={tool}
              onSelect={(next) => onToolChange?.(next)}
              variables={menuVariables}
            />
            <DrawingToolMenu
              group="annotations"
              tool={tool}
              onSelect={(next) => onToolChange?.(next)}
              variables={menuVariables}
            />
            <DrawingToolMenu
              group="icons"
              tool={tool}
              onSelect={(next) => onToolChange?.(next)}
              variables={menuVariables}
            />
          </ToolGroup>
          <ToolGroup>
            <ToolbarButton
              label="Measure"
              icon={<MeasureIcon />}
              active={tool === 'measure'}
              onClick={() =>
                onToolChange?.(tool === 'measure' ? 'cursor' : 'measure')
              }
            />
            <ToolbarButton
              label="Zoom in"
              icon={<ZoomInIcon />}
              active={tool === 'zoomIn'}
              onClick={() =>
                onToolChange?.(tool === 'zoomIn' ? 'cursor' : 'zoomIn')
              }
            />
          </ToolGroup>
          <ToolGroup>
            <ToolbarButton
              label="Magnet mode"
              icon={<MagnetIcon />}
              active={magnet}
              aria-pressed={magnet}
              onClick={onMagnetChange}
            />
            <ToolbarButton
              label="Stay in drawing mode"
              icon={<StayInDrawingIcon />}
              active={stayInDrawingMode}
              aria-pressed={stayInDrawingMode}
              onClick={onStayInDrawingModeChange}
            />
            <ToolbarButton
              label="Lock all drawing tools"
              icon={<LockIcon />}
              active={lockAll}
              aria-pressed={lockAll}
              onClick={onLockAllChange}
            />
            <ToolbarButton
              label="Hide all drawing tools"
              icon={<HideIcon />}
              active={hideAll}
              aria-pressed={hideAll}
              onClick={onHideAllChange}
            />
          </ToolGroup>
          <ToolGroup>
            <ToolbarButton
              label="Remove all drawing tools"
              icon={<RemoveIcon />}
              disabled={!hasDrawings}
              unavailableHint="No drawing objects are available."
              onClick={onClearAll}
            />
          </ToolGroup>
          <ToolGroup last>
            <ToolbarButton
              ref={objectTreeRef}
              label="Object tree"
              icon={<ObjectTreeIcon />}
              onClick={onOpenObjectTree}
            />
          </ToolGroup>
        </div>
      )}
      <button
        type="button"
        className="tc-toggle-left tc-tip"
        data-tooltip={label}
        aria-label={label}
        aria-expanded={!hidden}
        onClick={onToggleHidden}
      >
        {hidden ? <ChevronRightIcon /> : <ChevronLeftIcon />}
      </button>
    </>
  )
}
