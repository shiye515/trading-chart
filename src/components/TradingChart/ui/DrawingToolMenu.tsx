import { useRef, useState, type ReactElement } from 'react'
import type { ThemeVariables } from '../theme.js'
import type { DrawingTool } from '../drawings/types.js'
import {
  ArrowMarkerIcon,
  ArrowLineIcon,
  AnchoredVwapIcon,
  AnnotationIcon,
  BrushIcon,
  HighlighterIcon,
  CalloutIcon,
  CurveIcon,
  DoubleCurveIcon,
  PriceLabelIcon,
  PriceNoteIcon,
  CircleMarkerIcon,
  CrossLineIcon,
  DatePriceRangeIcon,
  ExtendedLineIcon,
  EmojiIcon,
  EllipseIcon,
  FlagMarkerIcon,
  GannBoxIcon,
  HorizontalLineIcon,
  HorizontalRayIcon,
  LongPositionIcon,
  MeasureIcon,
  PredictionIcon,
  ParallelChannelIcon,
  PolylineIcon,
  PatternsIcon,
  RayIcon,
  ShapesIcon,
  StarMarkerIcon,
  ShortPositionIcon,
  TrendLineIcon,
  VerticalLineIcon,
} from '../icons.js'
import { Menu, MenuItem } from './Menu.js'
import { ToolbarButton } from './ToolbarButton.js'

export type DrawingToolGroup =
  'lines' | 'shapes' | 'annotations' | 'icons' | 'prediction' | 'patterns'

const TOOLS: Record<
  DrawingToolGroup,
  readonly { id: DrawingTool; name: string }[]
> = {
  lines: [
    { id: 'trendLine', name: 'Trend line' },
    { id: 'arrowLine', name: 'Arrow line' },
    { id: 'polyline', name: 'Polyline' },
    { id: 'curve', name: 'Curve' },
    { id: 'doubleCurve', name: 'Double Curve' },
    { id: 'horizontalLine', name: 'Horizontal line' },
    { id: 'horizontalRay', name: 'Horizontal Ray' },
    { id: 'verticalLine', name: 'Vertical line' },
    { id: 'crossLine', name: 'Cross line' },
    { id: 'extendedLine', name: 'Extended line' },
    { id: 'ray', name: 'Ray' },
  ],
  shapes: [
    { id: 'rectangle', name: 'Rectangle' },
    { id: 'ellipse', name: 'Ellipse' },
    { id: 'parallelChannel', name: 'Parallel Channel' },
    { id: 'gannBox', name: 'Gann Box' },
    { id: 'pitchfork', name: "Andrews' Pitchfork" },
  ],
  annotations: [
    { id: 'text', name: 'Text' },
    { id: 'brush', name: 'Brush' },
    { id: 'highlighter', name: 'Highlighter' },
    { id: 'callout', name: 'Callout' },
    { id: 'priceLabel', name: 'Price Label' },
    { id: 'priceNote', name: 'Price Note' },
  ],
  icons: [
    { id: 'starMarker', name: 'Star' },
    { id: 'flagMarker', name: 'Flag' },
    { id: 'circleMarker', name: 'Circle' },
    { id: 'arrowMarker', name: 'Arrow' },
  ],
  prediction: [
    { id: 'priceRange', name: 'Price range' },
    { id: 'datePriceRange', name: 'Date and Price Range' },
    { id: 'anchoredVwap', name: 'Anchored VWAP' },
    { id: 'fixedRangeVolumeProfile', name: 'Fixed Range Volume Profile' },
    { id: 'longPosition', name: 'Long position' },
    { id: 'shortPosition', name: 'Short position' },
  ],
  patterns: [
    { id: 'trianglePattern', name: 'Triangle pattern' },
    { id: 'headAndShouldersPattern', name: 'Head and Shoulders' },
    { id: 'doubleTopBottomPattern', name: 'Double Top/Bottom pattern' },
    { id: 'elliottImpulseWave', name: 'Elliott Impulse Wave' },
    { id: 'elliottCorrectionWave', name: 'Elliott Correction Wave' },
  ],
}

const Icon = ({ tool }: { tool: DrawingTool }): ReactElement => {
  if (tool === 'starMarker') return <StarMarkerIcon />
  if (tool === 'flagMarker') return <FlagMarkerIcon />
  if (tool === 'circleMarker') return <CircleMarkerIcon />
  if (tool === 'arrowMarker') return <ArrowMarkerIcon />
  if (tool === 'arrowLine') return <ArrowLineIcon />
  if (tool === 'polyline') return <PolylineIcon />
  if (tool === 'curve') return <CurveIcon />
  if (tool === 'doubleCurve') return <DoubleCurveIcon />
  if (tool === 'priceRange') return <MeasureIcon />
  if (tool === 'datePriceRange') return <DatePriceRangeIcon />
  if (tool === 'anchoredVwap') return <AnchoredVwapIcon />
  if (tool === 'fixedRangeVolumeProfile') return <PredictionIcon />
  if (tool === 'longPosition') return <LongPositionIcon />
  if (tool === 'shortPosition') return <ShortPositionIcon />
  if (tool === 'text') return <AnnotationIcon />
  if (tool === 'brush') return <BrushIcon />
  if (tool === 'highlighter') return <HighlighterIcon />
  if (tool === 'callout') return <CalloutIcon />
  if (tool === 'priceLabel') return <PriceLabelIcon />
  if (tool === 'priceNote') return <PriceNoteIcon />
  if (tool === 'horizontalLine') return <HorizontalLineIcon />
  if (tool === 'horizontalRay') return <HorizontalRayIcon />
  if (tool === 'verticalLine') return <VerticalLineIcon />
  if (tool === 'crossLine') return <CrossLineIcon />
  if (tool === 'extendedLine') return <ExtendedLineIcon />
  if (tool === 'ray') return <RayIcon />
  if (tool === 'rectangle') return <ShapesIcon />
  if (tool === 'ellipse') return <EllipseIcon />
  if (tool === 'parallelChannel') return <ParallelChannelIcon />
  if (tool === 'gannBox') return <GannBoxIcon />
  if (tool === 'pitchfork') return <ParallelChannelIcon />
  if (
    tool === 'trianglePattern' ||
    tool === 'headAndShouldersPattern' ||
    tool === 'doubleTopBottomPattern' ||
    tool === 'elliottImpulseWave' ||
    tool === 'elliottCorrectionWave'
  )
    return <PatternsIcon />
  return <TrendLineIcon />
}

export interface DrawingToolMenuProps {
  group: DrawingToolGroup
  tool: DrawingTool
  onSelect: (tool: DrawingTool) => void
  variables: ThemeVariables
  hiddenTools?: readonly DrawingTool[]
}

/** Radio menu for selecting one of the drawing tools in a toolbar group. */
export function DrawingToolMenu({
  group,
  tool,
  onSelect,
  variables,
  hiddenTools = [],
}: DrawingToolMenuProps): ReactElement | null {
  const anchorRef = useRef<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const tools = TOOLS[group].filter((item) => !hiddenTools.includes(item.id))
  if (tools.length === 0) return null
  const active = tools.find((item) => item.id === tool)
  const label =
    group === 'lines'
      ? tools.length < TOOLS[group].length
        ? (active?.name ?? tools[0]?.name ?? 'Line tools')
        : 'Trend line'
      : group === 'shapes'
        ? 'Geometric shapes'
        : group === 'annotations'
          ? 'Annotation tools'
          : group === 'icons'
            ? 'Icons'
            : group === 'prediction'
              ? 'Prediction and measurement tools'
              : 'Patterns'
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
          ) : group === 'icons' ? (
            <EmojiIcon />
          ) : group === 'prediction' ? (
            <PredictionIcon />
          ) : (
            <PatternsIcon />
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
                : group === 'icons'
                  ? 'Icon markers'
                  : group === 'prediction'
                    ? 'Prediction and measurement tools'
                    : 'Pattern drawing tools'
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
