import {
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import type { DrawingMagnetMode, DrawingTool } from '../drawings/types.js'
import type { ThemeVariables } from '../theme.js'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CursorIcon,
  FibonacciArcsIcon,
  FibonacciCirclesIcon,
  FibonacciIcon,
  FibonacciSpiralIcon,
  FibonacciWedgeIcon,
  FibonacciExtensionIcon,
  GannFanIcon,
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
import { Menu, MenuItem } from './Menu.js'

export interface LeftToolbarProps {
  /** Whether the toolbar is collapsed. */
  hidden: boolean
  onToggleHidden: () => void
  objectTreeRef?: RefObject<HTMLButtonElement | null>
  onOpenObjectTree?: () => void
  tool?: DrawingTool
  onToolChange?: (tool: DrawingTool) => void
  magnetMode?: DrawingMagnetMode
  onMagnetModeChange?: (mode: DrawingMagnetMode) => void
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

function MagnetModeMenu({
  mode,
  onChange,
  variables,
}: {
  mode: DrawingMagnetMode
  onChange?: (mode: DrawingMagnetMode) => void
  variables: ThemeVariables
}): ReactElement {
  const anchorRef = useRef<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const label =
    mode === 'strong'
      ? 'Magnet mode: Strong Magnet'
      : mode === 'weak'
        ? 'Magnet mode: Weak Magnet'
        : 'Magnet mode: Off'
  const choices: readonly [DrawingMagnetMode, string][] = [
    ['off', 'Off'],
    ['weak', 'Weak Magnet'],
    ['strong', 'Strong Magnet'],
  ]
  return (
    <>
      <ToolbarButton
        ref={anchorRef}
        label={label}
        icon={<MagnetIcon />}
        active={mode !== 'off'}
        aria-haspopup="menu"
        aria-expanded={open}
        onKeyDown={(event) => {
          if (
            event.key === 'ArrowDown' ||
            event.key === 'Enter' ||
            event.key === ' '
          ) {
            event.preventDefault()
            setOpen(true)
          }
        }}
        onClick={() => setOpen((previous) => !previous)}
      />
      <Menu
        open={open}
        anchorRef={anchorRef}
        onClose={() => setOpen(false)}
        label="Magnet mode"
        variables={variables}
      >
        {choices.map(([value, name]) => (
          <MenuItem
            key={value}
            checked={mode === value}
            onSelect={() => onChange?.(value)}
          >
            {name}
          </MenuItem>
        ))}
      </Menu>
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
  magnetMode = 'off',
  onMagnetModeChange,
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
              label="Fibonacci Arcs"
              icon={<FibonacciArcsIcon />}
              active={tool === 'fibonacciArcs'}
              onClick={() => onToolChange?.('fibonacciArcs')}
            />
            <ToolbarButton
              label="Fibonacci Circles"
              icon={<FibonacciCirclesIcon />}
              active={tool === 'fibonacciCircles'}
              onClick={() => onToolChange?.('fibonacciCircles')}
            />
            <ToolbarButton
              label="Fibonacci Spiral"
              icon={<FibonacciSpiralIcon />}
              active={tool === 'fibonacciSpiral'}
              onClick={() => onToolChange?.('fibonacciSpiral')}
            />
            <ToolbarButton
              label="Fibonacci Wedge"
              icon={<FibonacciWedgeIcon />}
              active={tool === 'fibonacciWedge'}
              onClick={() => onToolChange?.('fibonacciWedge')}
            />
            <ToolbarButton
              label="Gann Fan"
              icon={<GannFanIcon />}
              active={tool === 'gannFan'}
              onClick={() => onToolChange?.('gannFan')}
            />
            <ToolbarButton
              label="Fibonacci Channel"
              icon={<FibonacciIcon />}
              active={tool === 'fibonacciChannel'}
              onClick={() => onToolChange?.('fibonacciChannel')}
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
            <MagnetModeMenu
              mode={magnetMode}
              onChange={onMagnetModeChange}
              variables={menuVariables}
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
