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
  DEFAULT_DRAWING_TOOLBAR_OPTIONS,
  type ChartDrawingToolbarOptions,
} from '../toolbarOptions.js'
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
  options?: ChartDrawingToolbarOptions
  toolVisibility?: Partial<Record<DrawingTool, boolean>>
}

const TOOL_GROUPS = {
  lines: [
    'trendLine',
    'arrowLine',
    'polyline',
    'curve',
    'doubleCurve',
    'horizontalLine',
    'horizontalRay',
    'verticalLine',
    'crossLine',
    'extendedLine',
    'ray',
  ],
  patterns: [
    'trianglePattern',
    'headAndShouldersPattern',
    'doubleTopBottomPattern',
    'elliottImpulseWave',
    'elliottCorrectionWave',
  ],
  prediction: [
    'priceRange',
    'datePriceRange',
    'anchoredVwap',
    'fixedRangeVolumeProfile',
    'longPosition',
    'shortPosition',
  ],
  shapes: ['rectangle', 'ellipse', 'parallelChannel', 'gannBox', 'pitchfork'],
  annotations: [
    'text',
    'brush',
    'highlighter',
    'callout',
    'priceLabel',
    'priceNote',
  ],
  icons: ['starMarker', 'flagMarker', 'circleMarker', 'arrowMarker'],
} as const satisfies Record<
  'lines' | 'patterns' | 'prediction' | 'shapes' | 'annotations' | 'icons',
  readonly DrawingTool[]
>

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
  options = DEFAULT_DRAWING_TOOLBAR_OPTIONS,
  toolVisibility,
}: LeftToolbarProps): ReactElement {
  const label = hidden ? 'Show drawing toolbar' : 'Hide drawing toolbar'
  const menuVariables = variables ?? themeVariables(lightTheme)
  const isToolVisible = (tool: DrawingTool): boolean =>
    toolVisibility?.[tool] !== false
  const groupVisible = (group: keyof typeof TOOL_GROUPS): boolean =>
    TOOL_GROUPS[group].some(isToolVisible)
  const primaryToolsVisible =
    isToolVisible('cursor') ||
    groupVisible('lines') ||
    groupVisible('patterns') ||
    groupVisible('prediction') ||
    groupVisible('shapes') ||
    groupVisible('annotations') ||
    groupVisible('icons') ||
    isToolVisible('fibonacciRetracement') ||
    isToolVisible('fibonacciFan') ||
    isToolVisible('fibonacciArcs') ||
    isToolVisible('fibonacciCircles') ||
    isToolVisible('fibonacciSpiral') ||
    isToolVisible('fibonacciWedge') ||
    isToolVisible('gannFan') ||
    isToolVisible('fibonacciChannel') ||
    isToolVisible('fibonacciTimeZones') ||
    isToolVisible('fibonacciExtension')
  const navigationToolsVisible =
    isToolVisible('measure') || isToolVisible('zoomIn')
  const controlsVisible =
    options.magnetMode ||
    options.stayInDrawingMode ||
    options.lockAll ||
    options.hideAll
  const removeVisible = options.removeAll
  const objectTreeVisible = options.objectTree
  const hasAnyToolbarItem =
    primaryToolsVisible ||
    navigationToolsVisible ||
    controlsVisible ||
    removeVisible ||
    objectTreeVisible
  return (
    <>
      {hasAnyToolbarItem && !hidden && (
        <div className="tc-chart__left" role="group" aria-label="Drawing tools">
          {primaryToolsVisible && (
            <ToolGroup
              last={
                !navigationToolsVisible &&
                !controlsVisible &&
                !removeVisible &&
                !objectTreeVisible
              }
            >
              {isToolVisible('cursor') && (
                <ToolbarButton
                  label="Cursor"
                  icon={<CursorIcon />}
                  active={tool === 'cursor'}
                  onClick={() => onToolChange?.('cursor')}
                />
              )}
              {groupVisible('lines') && (
                <DrawingToolMenu
                  group="lines"
                  tool={tool}
                  onSelect={(next) => onToolChange?.(next)}
                  variables={menuVariables}
                  hiddenTools={Object.entries(toolVisibility ?? {})
                    .filter(([, visible]) => visible === false)
                    .map(([tool]) => tool as DrawingTool)}
                />
              )}
              {isToolVisible('fibonacciRetracement') && (
                <ToolbarButton
                  label="Fibonacci retracement"
                  icon={<FibonacciIcon />}
                  active={tool === 'fibonacciRetracement'}
                  onClick={() => onToolChange?.('fibonacciRetracement')}
                />
              )}
              {isToolVisible('fibonacciFan') && (
                <ToolbarButton
                  label="Fibonacci Fan"
                  icon={<FibonacciIcon />}
                  active={tool === 'fibonacciFan'}
                  onClick={() => onToolChange?.('fibonacciFan')}
                />
              )}
              {isToolVisible('fibonacciArcs') && (
                <ToolbarButton
                  label="Fibonacci Arcs"
                  icon={<FibonacciArcsIcon />}
                  active={tool === 'fibonacciArcs'}
                  onClick={() => onToolChange?.('fibonacciArcs')}
                />
              )}
              {isToolVisible('fibonacciCircles') && (
                <ToolbarButton
                  label="Fibonacci Circles"
                  icon={<FibonacciCirclesIcon />}
                  active={tool === 'fibonacciCircles'}
                  onClick={() => onToolChange?.('fibonacciCircles')}
                />
              )}
              {isToolVisible('fibonacciSpiral') && (
                <ToolbarButton
                  label="Fibonacci Spiral"
                  icon={<FibonacciSpiralIcon />}
                  active={tool === 'fibonacciSpiral'}
                  onClick={() => onToolChange?.('fibonacciSpiral')}
                />
              )}
              {isToolVisible('fibonacciWedge') && (
                <ToolbarButton
                  label="Fibonacci Wedge"
                  icon={<FibonacciWedgeIcon />}
                  active={tool === 'fibonacciWedge'}
                  onClick={() => onToolChange?.('fibonacciWedge')}
                />
              )}
              {isToolVisible('gannFan') && (
                <ToolbarButton
                  label="Gann Fan"
                  icon={<GannFanIcon />}
                  active={tool === 'gannFan'}
                  onClick={() => onToolChange?.('gannFan')}
                />
              )}
              {isToolVisible('fibonacciChannel') && (
                <ToolbarButton
                  label="Fibonacci Channel"
                  icon={<FibonacciIcon />}
                  active={tool === 'fibonacciChannel'}
                  onClick={() => onToolChange?.('fibonacciChannel')}
                />
              )}
              {isToolVisible('fibonacciTimeZones') && (
                <ToolbarButton
                  label="Fibonacci Time Zones"
                  icon={<FibonacciIcon />}
                  active={tool === 'fibonacciTimeZones'}
                  onClick={() => onToolChange?.('fibonacciTimeZones')}
                />
              )}
              {isToolVisible('fibonacciExtension') && (
                <ToolbarButton
                  label="Trend-Based Fib Extension"
                  icon={<FibonacciExtensionIcon />}
                  active={tool === 'fibonacciExtension'}
                  onClick={() => onToolChange?.('fibonacciExtension')}
                />
              )}
              {groupVisible('patterns') && (
                <DrawingToolMenu
                  group="patterns"
                  tool={tool}
                  onSelect={(next) => onToolChange?.(next)}
                  variables={menuVariables}
                  hiddenTools={Object.entries(toolVisibility ?? {})
                    .filter(([, visible]) => visible === false)
                    .map(([tool]) => tool as DrawingTool)}
                />
              )}
              {groupVisible('prediction') && (
                <DrawingToolMenu
                  group="prediction"
                  tool={tool}
                  onSelect={(next) => onToolChange?.(next)}
                  variables={menuVariables}
                  hiddenTools={Object.entries(toolVisibility ?? {})
                    .filter(([, visible]) => visible === false)
                    .map(([tool]) => tool as DrawingTool)}
                />
              )}
              {groupVisible('shapes') && (
                <DrawingToolMenu
                  group="shapes"
                  tool={tool}
                  onSelect={(next) => onToolChange?.(next)}
                  variables={menuVariables}
                  hiddenTools={Object.entries(toolVisibility ?? {})
                    .filter(([, visible]) => visible === false)
                    .map(([tool]) => tool as DrawingTool)}
                />
              )}
              {groupVisible('annotations') && (
                <DrawingToolMenu
                  group="annotations"
                  tool={tool}
                  onSelect={(next) => onToolChange?.(next)}
                  variables={menuVariables}
                  hiddenTools={Object.entries(toolVisibility ?? {})
                    .filter(([, visible]) => visible === false)
                    .map(([tool]) => tool as DrawingTool)}
                />
              )}
              {groupVisible('icons') && (
                <DrawingToolMenu
                  group="icons"
                  tool={tool}
                  onSelect={(next) => onToolChange?.(next)}
                  variables={menuVariables}
                  hiddenTools={Object.entries(toolVisibility ?? {})
                    .filter(([, visible]) => visible === false)
                    .map(([tool]) => tool as DrawingTool)}
                />
              )}
            </ToolGroup>
          )}
          {navigationToolsVisible && (
            <ToolGroup
              last={!controlsVisible && !removeVisible && !objectTreeVisible}
            >
              {isToolVisible('measure') && (
                <ToolbarButton
                  label="Measure"
                  icon={<MeasureIcon />}
                  active={tool === 'measure'}
                  onClick={() =>
                    onToolChange?.(tool === 'measure' ? 'cursor' : 'measure')
                  }
                />
              )}
              {isToolVisible('zoomIn') && (
                <ToolbarButton
                  label="Zoom in"
                  icon={<ZoomInIcon />}
                  active={tool === 'zoomIn'}
                  onClick={() =>
                    onToolChange?.(tool === 'zoomIn' ? 'cursor' : 'zoomIn')
                  }
                />
              )}
            </ToolGroup>
          )}
          {controlsVisible && (
            <ToolGroup last={!removeVisible && !objectTreeVisible}>
              {options.magnetMode && (
                <MagnetModeMenu
                  mode={magnetMode}
                  onChange={onMagnetModeChange}
                  variables={menuVariables}
                />
              )}
              {options.stayInDrawingMode && (
                <ToolbarButton
                  label="Stay in drawing mode"
                  icon={<StayInDrawingIcon />}
                  active={stayInDrawingMode}
                  aria-pressed={stayInDrawingMode}
                  onClick={onStayInDrawingModeChange}
                />
              )}
              {options.lockAll && (
                <ToolbarButton
                  label="Lock all drawing tools"
                  icon={<LockIcon />}
                  active={lockAll}
                  aria-pressed={lockAll}
                  onClick={onLockAllChange}
                />
              )}
              {options.hideAll && (
                <ToolbarButton
                  label="Hide all drawing tools"
                  icon={<HideIcon />}
                  active={hideAll}
                  aria-pressed={hideAll}
                  onClick={onHideAllChange}
                />
              )}
            </ToolGroup>
          )}
          {removeVisible && (
            <ToolGroup last={!objectTreeVisible}>
              <ToolbarButton
                label="Remove all drawing tools"
                icon={<RemoveIcon />}
                disabled={!hasDrawings}
                unavailableHint="No drawing objects are available."
                onClick={onClearAll}
              />
            </ToolGroup>
          )}
          {objectTreeVisible && (
            <ToolGroup last>
              <ToolbarButton
                ref={objectTreeRef}
                label="Object tree"
                icon={<ObjectTreeIcon />}
                onClick={onOpenObjectTree}
              />
            </ToolGroup>
          )}
        </div>
      )}
      {options.toggleVisibility && hasAnyToolbarItem && (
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
      )}
    </>
  )
}
