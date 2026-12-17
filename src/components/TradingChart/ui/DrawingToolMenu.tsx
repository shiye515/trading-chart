import { useRef, useState, type ReactElement } from 'react'
import type { ThemeVariables } from '../theme.js'
import type { DrawingTool } from '../drawings/types.js'
import {
  ArrowMarkerIcon,
  AnnotationIcon,
  CircleMarkerIcon,
  EmojiIcon,
  FlagMarkerIcon,
  HorizontalLineIcon,
  RayIcon,
  ShapesIcon,
  StarMarkerIcon,
  TrendLineIcon,
} from '../icons.js'
import { Menu, MenuItem } from './Menu.js'
import { ToolbarButton } from './ToolbarButton.js'

export type DrawingToolGroup = 'lines' | 'shapes' | 'annotations' | 'icons'

const TOOLS: Record<
  DrawingToolGroup,
  readonly { id: DrawingTool; name: string }[]
> = {
  lines: [
    { id: 'trendLine', name: 'Trend line' },
    { id: 'horizontalLine', name: 'Horizontal line' },
    { id: 'ray', name: 'Ray' },
  ],
  shapes: [{ id: 'rectangle', name: 'Rectangle' }],
  annotations: [{ id: 'text', name: 'Text' }],
  icons: [
    { id: 'starMarker', name: 'Star' },
    { id: 'flagMarker', name: 'Flag' },
    { id: 'circleMarker', name: 'Circle' },
    { id: 'arrowMarker', name: 'Arrow' },
  ],
}

const Icon = ({ tool }: { tool: DrawingTool }): ReactElement => {
  if (tool === 'starMarker') return <StarMarkerIcon />
  if (tool === 'flagMarker') return <FlagMarkerIcon />
  if (tool === 'circleMarker') return <CircleMarkerIcon />
  if (tool === 'arrowMarker') return <ArrowMarkerIcon />
  if (tool === 'text') return <AnnotationIcon />
  if (tool === 'horizontalLine') return <HorizontalLineIcon />
  if (tool === 'ray') return <RayIcon />
  if (tool === 'rectangle') return <ShapesIcon />
  return <TrendLineIcon />
}

export interface DrawingToolMenuProps {
  group: DrawingToolGroup
  tool: DrawingTool
  onSelect: (tool: DrawingTool) => void
  variables: ThemeVariables
}

/** Radio menu for selecting one of the drawing tools in a toolbar group. */
export function DrawingToolMenu({
  group,
  tool,
  onSelect,
  variables,
}: DrawingToolMenuProps): ReactElement {
  const anchorRef = useRef<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const tools = TOOLS[group]
  const active = tools.find((item) => item.id === tool)
  const label =
    group === 'lines'
      ? 'Trend line'
      : group === 'shapes'
        ? 'Geometric shapes'
        : group === 'annotations'
          ? 'Annotation tools'
          : 'Icons'
  return (
    <>
      <ToolbarButton
        ref={anchorRef}
        label={label}
        icon={
          group === 'lines' ? (
            <Icon tool={active?.id ?? 'trendLine'} />
          ) : group === 'shapes' ? (
            <ShapesIcon />
          ) : group === 'annotations' ? (
            <AnnotationIcon />
          ) : (
            <EmojiIcon />
          )
        }
        active={active !== undefined}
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
        label={
          group === 'lines'
            ? 'Line drawing tools'
            : group === 'shapes'
              ? 'Shape drawing tools'
              : group === 'annotations'
                ? 'Annotation tools'
                : 'Icon markers'
        }
        variables={variables}
      >
        {tools.map((item) => (
          <MenuItem
            key={item.id}
            checked={tool === item.id}
            onSelect={() => onSelect(item.id)}
          >
            <Icon tool={item.id} />
            {item.name}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
