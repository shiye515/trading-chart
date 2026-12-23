import type { ReactElement, ReactNode } from 'react'
import type { ChartStyle } from './seriesStyles.js'

/**
 * Line icons of the chart shell, drawn on a 28×28 grid and sized by their
 * container. They are decorative: the button's label names it.
 */
function Svg({ children }: { children: ReactNode }): ReactElement {
  return (
    <svg
      viewBox="0 0 28 28"
      width="28"
      height="28"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function SearchIcon(): ReactElement {
  return (
    <Svg>
      <circle cx={12.5} cy={12.5} r={6.5} />
      <path d="M17.5 17.5 23 23" />
    </Svg>
  )
}

export function CompareIcon(): ReactElement {
  return (
    <Svg>
      <path d="M9 5.5v3M9 19.5v3" />
      <rect x={6.5} y={8.5} width={5} height={11} />
      <path d="M19.5 8.5v6M16.5 11.5h6" />
    </Svg>
  )
}

const styleGlyphs: Record<ChartStyle, ReactElement> = {
  bars: <path d="M8 8v15M4 18h4m0-6h4M20 4v15M16 9h4m0 6h4" />,
  candles: (
    <path
      d="M8 5v3m0 10v5M19 9v3m0 7v4M5 8h6v10H5zM16 12h6v7h-6z"
      fill="currentColor"
    />
  ),
  hollowCandles: (
    <>
      <path d="M8 5v3m0 10v5M19 9v3m0 7v4M5 8h6v10H5z" />
      <path d="M16 12h6v7h-6z" fill="currentColor" />
    </>
  ),
  hlcBars: <path d="M6 8v15m0-11h5M17 4v15m0-4h5" />,
  line: <path d="M4 20l6-9 7 5 7-10" />,
  lineWithMarkers: (
    <>
      <path d="M4 20l6-9 7 5 7-10" />
      <g fill="currentColor">
        <circle cx={4} cy={20} r={1.5} />
        <circle cx={10} cy={11} r={1.5} />
        <circle cx={17} cy={16} r={1.5} />
        <circle cx={24} cy={6} r={1.5} />
      </g>
    </>
  ),
  stepLine: <path d="M4 21h5V11h6v5h5V6h4" />,
  area: (
    <>
      <path
        d="M4 20l6-9 7 5 7-10v17H4z"
        fill="currentColor"
        fillOpacity={0.2}
        stroke="none"
      />
      <path d="M4 20l6-9 7 5 7-10" />
    </>
  ),
  hlcArea: (
    <>
      <path
        d="M4 12l7-6 6 3 7-5v12l-7 5-6-3-7 6z"
        fill="currentColor"
        fillOpacity={0.2}
      />
      <path d="M4 18l7-6 6 3 7-5" />
    </>
  ),
  baseline: (
    <>
      <path d="M4 9l6 12 8-15 6 12" />
      <path d="M3 14h22" strokeDasharray="2 3" />
    </>
  ),
  columns: (
    <path d="M5 23V12h4v11zM12 23V5h4v18zM19 23v-8h4v8z" fill="currentColor" />
  ),
  highLow: <path d="M5 10h6v13H5zM17 5h6v12h-6z" />,
  heikinAshi: (
    <>
      <path d="M6 14v9m8-14v11m8-16v11" />
      <path d="M4 16h4v5H4zM12 11h4v7h-4zM20 6h4v7h-4z" fill="currentColor" />
    </>
  ),
  lineBreak: <path d="M4 21h5v-5h5V9h5v5h5" />,
  renko: (
    <path d="M4 19h7v5H4zM11 13h7v5h-7zM18 7h7v5h-7z" fill="currentColor" />
  ),
  kagi: <path d="M4 21h5V8h5v11h5V5h5" />,
  pointAndFigure: (
    <>
      <path d="m5 8 6 6m0-6-6 6M17 17l6 6m0-6-6 6" />
      <circle cx={8} cy={20} r={3} />
      <circle cx={20} cy={8} r={3} />
    </>
  ),
  range: <path d="M4 21h4V9h4v8h4V5h4" />,
}

export function ChartStyleIcon({
  chartStyle,
}: {
  chartStyle: ChartStyle
}): ReactElement {
  return <Svg>{styleGlyphs[chartStyle]}</Svg>
}

export function IndicatorsIcon(): ReactElement {
  return (
    <Svg>
      <path d="M4 18.5c3-8 5.5-8 8 0s5 8 8 0" />
    </Svg>
  )
}

export function TemplatesIcon(): ReactElement {
  return (
    <Svg>
      <rect x={5} y={5} width={8} height={8} rx={1} />
      <rect x={15} y={5} width={8} height={8} rx={1} />
      <rect x={5} y={15} width={8} height={8} rx={1} />
      <path d="M15 17.5h8M15 20.5h8" />
    </Svg>
  )
}

export function UndoIcon(): ReactElement {
  return (
    <Svg>
      <path d="M11 7.5 5.5 13l5.5 5.5" />
      <path d="M5.5 13H16a5 5 0 0 1 0 10h-3" />
    </Svg>
  )
}

export function RedoIcon(): ReactElement {
  return (
    <Svg>
      <path d="M17 7.5 22.5 13 17 18.5" />
      <path d="M22.5 13H12a5 5 0 0 0 0 10h3" />
    </Svg>
  )
}

export function SaveIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 5h14l4 4v14H5z" />
      <path d="M9 5v6h9V5" />
      <path d="M8.5 23v-7h11v7" />
    </Svg>
  )
}

export function LayoutsIcon(): ReactElement {
  return (
    <Svg>
      <rect x={5} y={5} width={18} height={18} rx={1.5} />
      <path d="M5 12.5h18M12.5 12.5V23" />
    </Svg>
  )
}

export function QuickSearchIcon(): ReactElement {
  return (
    <Svg>
      <circle cx={13} cy={13} r={8} />
      <path d="M19 19l5 5" />
      <path d="M9 15.5l2.5-3.5 2 2 3-4.5" />
    </Svg>
  )
}

export function SettingsIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 9h3.5M13.5 9H23M5 14h9.5M19.5 14H23M5 19h1.5M11.5 19H23" />
      <circle cx={11} cy={9} r={2.25} />
      <circle cx={17} cy={14} r={2.25} />
      <circle cx={9} cy={19} r={2.25} />
    </Svg>
  )
}

export function FullscreenIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 11V5h6M17 5h6v6M23 17v6h-6M11 23H5v-6" />
    </Svg>
  )
}

export function ExitFullscreenIcon(): ReactElement {
  return (
    <Svg>
      <path d="M11 5v6H5M17 5v6h6M23 17h-6v6M11 23v-6H5" />
    </Svg>
  )
}

export function SnapshotIcon(): ReactElement {
  return (
    <Svg>
      <path d="M4.5 9.5h4.2l2-3h6.6l2 3h4.2V21h-19z" />
      <circle cx={14} cy={15} r={3.5} />
    </Svg>
  )
}

export function CursorIcon(): ReactElement {
  return (
    <Svg>
      <path d="M14 5v18M5 14h18" />
      <circle cx={14} cy={14} r={2.5} />
    </Svg>
  )
}

export function TrendLineIcon(): ReactElement {
  return (
    <Svg>
      <path d="M8 20 20 8" />
      <circle cx={7.5} cy={20.5} r={1.6} />
      <circle cx={20.5} cy={7.5} r={1.6} />
    </Svg>
  )
}

export function PolylineIcon(): ReactElement {
  return (
    <Svg>
      <path d="m4 20 7-8 5 4 8-10" />
      <circle cx={4} cy={20} r={1.5} />
      <circle cx={11} cy={12} r={1.5} />
      <circle cx={16} cy={16} r={1.5} />
      <circle cx={24} cy={6} r={1.5} />
    </Svg>
  )
}

export function CurveIcon(): ReactElement {
  return (
    <Svg>
      <path d="M4 20c4-1 5-13 11-13s5 10 9 11" />
      <circle cx={4} cy={20} r={1.5} />
      <circle cx={15} cy={7} r={1.5} />
      <circle cx={24} cy={18} r={1.5} />
    </Svg>
  )
}

export function DoubleCurveIcon(): ReactElement {
  return (
    <Svg>
      <path d="M4 8c4 0 5 8 10 8s6-8 10-8" />
      <path d="M4 20c4 0 5-8 10-8s6 8 10 8" />
      <circle cx={4} cy={8} r={1.4} />
      <circle cx={4} cy={20} r={1.4} />
      <circle cx={14} cy={14} r={1.4} />
      <circle cx={24} cy={8} r={1.4} />
      <circle cx={24} cy={20} r={1.4} />
    </Svg>
  )
}

export function HorizontalLineIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 14h18" />
      <path d="M9 10v8M19 10v8" strokeDasharray="2 2" />
    </Svg>
  )
}

export function HorizontalRayIcon(): ReactElement {
  return (
    <Svg>
      <path d="M8 14h15" />
      <circle cx={7} cy={14} r={1.5} />
    </Svg>
  )
}

export function VerticalLineIcon(): ReactElement {
  return (
    <Svg>
      <path d="M14 5v18" />
      <path d="M9 8h10M9 20h10" strokeDasharray="2 2" />
    </Svg>
  )
}

export function CrossLineIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 14h18M14 5v18" />
      <circle cx="14" cy="14" r="2" />
    </Svg>
  )
}

export function ExtendedLineIcon(): ReactElement {
  return (
    <Svg>
      <path d="M4 20 24 8" />
      <path d="M4 20v-5m0 5h5M24 8v5m0-5h-5" />
    </Svg>
  )
}

export function RayIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 21 22 6" />
      <path d="M16 6h6v6" />
      <circle cx={5} cy={21} r={1.5} />
    </Svg>
  )
}

export function FibonacciIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 6h18M5 22h18" />
      <path d="M5 14h18" strokeDasharray="2.5 2.5" />
    </Svg>
  )
}

export function FibonacciArcsIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 22a7 7 0 0 1 7-7M5 22a12 12 0 0 1 12-12M5 22A17 17 0 0 1 22 5" />
      <circle cx={5} cy={22} r={1.5} />
    </Svg>
  )
}

export function FibonacciCirclesIcon(): ReactElement {
  return (
    <Svg>
      <circle cx={7} cy={16} r={3} />
      <circle cx={7} cy={16} r={6} />
      <circle cx={7} cy={16} r={9} />
      <path d="M7 16 16 7" />
    </Svg>
  )
}

export function FibonacciSpiralIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 20c2 2 4 1 4-1 0-2-4-2-4 1s5 4 8 1 3-7 0-9-7 0-7 4 5 5 9 3 5-6 3-10" />
      <circle cx={5} cy={20} r={1.3} />
    </Svg>
  )
}

export function FibonacciWedgeIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 22 22 8M5 22 22 17" />
      <path d="M5 22a7 7 0 0 1 7-7M5 22a12 12 0 0 1 12-12M5 22A17 17 0 0 1 22 5" />
      <path d="M5 22 22 5 22 22Z" fill="currentColor" opacity={0.12} />
    </Svg>
  )
}

export function GannFanIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 21 22 21M5 21 22 17M5 21 22 12M5 21 22 7" />
      <circle cx={5} cy={21} r={1.5} />
    </Svg>
  )
}

export function FibonacciExtensionIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 22 11 16 16 11 23 5" />
      <path d="M11 21h12M16 16h7M20 12h3" />
    </Svg>
  )
}

export function PatternsIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 18.5l4.5-9 4 7 4.5-9.5 5 8" />
    </Svg>
  )
}

export function PredictionIcon(): ReactElement {
  return (
    <Svg>
      <path d="M6 21 17.5 9.5" />
      <path d="M11.5 9.5h6v6" />
    </Svg>
  )
}

export function LongPositionIcon(): ReactElement {
  return (
    <Svg>
      <path d="M14 23V6M8 12l6-6 6 6" />
      <path d="M5 18h18" />
    </Svg>
  )
}

export function ShortPositionIcon(): ReactElement {
  return (
    <Svg>
      <path d="M14 5v17m-6-6 6 6 6-6" />
      <path d="M5 10h18" />
    </Svg>
  )
}

export function ShapesIcon(): ReactElement {
  return (
    <Svg>
      <rect x={5} y={5} width={10.5} height={10.5} />
      <circle cx={18} cy={18} r={5.5} />
    </Svg>
  )
}

export function GannBoxIcon(): ReactElement {
  return (
    <Svg>
      <rect x={5} y={5} width={18} height={18} />
      <path d="M11 5v18M17 5v18M5 11h18M5 17h18" />
    </Svg>
  )
}

export function EllipseIcon(): ReactElement {
  return (
    <Svg>
      <ellipse cx="14" cy="14" rx="9" ry="6" />
    </Svg>
  )
}

export function ParallelChannelIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 21 21 7M8 23 24 9M9 19l8-7" />
    </Svg>
  )
}

export function AnnotationIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5.5 6h17v11.5h-9l-4 4v-4h-4z" />
    </Svg>
  )
}

export function BrushIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 20c2-8 3 3 6-7 2-7 2 9 5 0 2-6 2 4 5-3" />
      <path d="m18.5 5.5 2 2" />
    </Svg>
  )
}

export function HighlighterIcon(): ReactElement {
  return (
    <Svg>
      <path
        d="M5 19c2-8 3 3 6-7 2-7 2 9 5 0 2-6 2 4 5-3"
        strokeWidth={4}
        opacity={0.5}
      />
      <path d="m18.5 5.5 2 2" />
    </Svg>
  )
}

export function CalloutIcon(): ReactElement {
  return (
    <Svg>
      <path d="M8 4h15v13H14l-6 5v-5z" />
      <path d="M8 17 4 21M13 9h6M13 12h5" />
    </Svg>
  )
}

export function PriceLabelIcon(): ReactElement {
  return (
    <Svg>
      <circle cx={6} cy={19} r={2} />
      <path d="M8 19h4l3-4h8V6H12L8 11z" />
      <path d="M14 9h6M14 12h4" />
    </Svg>
  )
}

export function PriceNoteIcon(): ReactElement {
  return (
    <Svg>
      <circle cx={6} cy={20} r={2} />
      <path d="M8 20h3l3-4h8V5H11l-3 4z" />
      <path d="M12 9h7M12 12h5" />
      <path d="M12 16 9 20" />
    </Svg>
  )
}

export function EmojiIcon(): ReactElement {
  return (
    <Svg>
      <circle cx={14} cy={14} r={9} />
      <path d="M10.5 11.5h.01M17.5 11.5h.01" />
      <path d="M9.5 16c1.2 2 2.7 3 4.5 3s3.3-1 4.5-3" />
    </Svg>
  )
}

export function StarMarkerIcon(): ReactElement {
  return (
    <Svg>
      <path d="m14 4 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" />
    </Svg>
  )
}

export function FlagMarkerIcon(): ReactElement {
  return (
    <Svg>
      <path d="M7 23V4" />
      <path d="M7 5h14l-3.5 4 3.5 4H7" />
    </Svg>
  )
}

export function CircleMarkerIcon(): ReactElement {
  return (
    <Svg>
      <circle cx={14} cy={14} r={8} />
    </Svg>
  )
}

export function ArrowMarkerIcon(): ReactElement {
  return (
    <Svg>
      <path d="M14 23V5M7 12l7-7 7 7" />
    </Svg>
  )
}

export function ArrowLineIcon(): ReactElement {
  return (
    <Svg>
      <path d="M4 22 22 4M13 4h9v9" />
    </Svg>
  )
}

export function MeasureIcon(): ReactElement {
  return (
    <Svg>
      <rect x={4} y={10} width={20} height={8} rx={1} />
      <path d="M8 10v3M12 10v4.5M16 10v3M20 10v4.5" />
    </Svg>
  )
}

export function DatePriceRangeIcon(): ReactElement {
  return (
    <Svg>
      <rect x={5} y={6} width={18} height={16} rx={2} />
      <path d="M9 4v4M19 4v4M5 11h18M9 15h10M9 18h6" />
    </Svg>
  )
}

export function AnchoredVwapIcon(): ReactElement {
  return (
    <Svg>
      <path d="M4.5 21.5h19M7 6v15.5" />
      <path d="M7 18.5c3.5-.5 4.5-3.5 7-5.5s4.5-2.5 9-6" />
      <circle cx={7} cy={18.5} r={1.5} />
    </Svg>
  )
}

export function ZoomInIcon(): ReactElement {
  return (
    <Svg>
      <circle cx={12.5} cy={12.5} r={7.5} />
      <path d="M18 18l5 5" />
      <path d="M9.5 12.5h6M12.5 9.5v6" />
    </Svg>
  )
}

export function MagnetIcon(): ReactElement {
  return (
    <Svg>
      <path d="M8.5 5v9a5.5 5.5 0 0 0 11 0V5" />
      <path d="M8.5 9.5h4.5M15 9.5h4.5" />
    </Svg>
  )
}

export function StayInDrawingIcon(): ReactElement {
  return (
    <Svg>
      <path d="M6.5 21.5l1.2-4.2L18.2 6.8l3 3L10.7 20.3z" />
      <path d="M16.2 8.8l3 3" />
    </Svg>
  )
}

export function LockIcon(): ReactElement {
  return (
    <Svg>
      <rect x={7} y={12.5} width={14} height={9.5} rx={2} />
      <path d="M10 12.5V10a4 4 0 0 1 8 0v2.5" />
    </Svg>
  )
}

export function HideIcon(): ReactElement {
  return (
    <Svg>
      <path d="M4 14s3.5-5.5 10-5.5S24 14 24 14s-3.5 5.5-10 5.5S4 14 4 14z" />
      <circle cx={14} cy={14} r={2.5} />
      <path d="M6 22 22 6" />
    </Svg>
  )
}

export function RemoveIcon(): ReactElement {
  return (
    <Svg>
      <path d="M6 8.5h16M11 8.5v-3h6v3" />
      <path d="M8 8.5l1 13.5h10l1-13.5" />
      <path d="M12 12.5v5.5M16 12.5v5.5" />
    </Svg>
  )
}

export function ObjectTreeIcon(): ReactElement {
  return (
    <Svg>
      <path d="M5 8h18M9 14h14M13 20h10" />
    </Svg>
  )
}

export function GoToIcon(): ReactElement {
  return (
    <Svg>
      <rect x={5} y={6.5} width={18} height={16} rx={2} />
      <path d="M5 11.5h18M10 4.5v4M18 4.5v4" />
    </Svg>
  )
}

export function ChevronDownIcon(): ReactElement {
  return (
    <Svg>
      <path d="m9.5 12 4.5 4.5L18.5 12" />
    </Svg>
  )
}

export function ChevronUpIcon(): ReactElement {
  return (
    <Svg>
      <path d="M9.5 16 14 11.5l4.5 4.5" />
    </Svg>
  )
}

/** Narrow chevron of the drawing-toolbar toggle, drawn on a 6×9 grid. */
export function ChevronLeftIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 6 9"
      width={6}
      height={9}
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 1 1.5 4.5 5 8" />
    </svg>
  )
}

export function ChevronRightIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 6 9"
      width={6}
      height={9}
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M1 1l3.5 3.5L1 8" />
    </svg>
  )
}
