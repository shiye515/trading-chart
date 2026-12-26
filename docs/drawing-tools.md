# Drawing tools

[Open the drawing tools live demo](https://shiye515.github.io/trading-chart/feature.html?feature=drawing-tools).

The left toolbar provides Trend line, Arrow line, Polyline, Horizontal line, Horizontal Ray, Vertical line,
Cross line, Extended line, Ray, Rectangle, Ellipse, Parallel Channel, Gann Box, Andrews' Pitchfork, Triangle pattern,
Head and Shoulders, Double Top/Bottom, Elliott Impulse Wave, Elliott Correction Wave, Fibonacci retracement, Fibonacci Fan, Fibonacci Arcs, Fibonacci Circles, Fibonacci Spiral, Fibonacci Wedge, Gann Fan, Fibonacci Channel, Fibonacci Time Zones and Trend-Based Fib Extension tools. Annotation tools provides Text, Callout, Price Label, Price Note, Brush and Highlighter; Icons provides
Star, Flag, Circle and Arrow markers. Choose line types from the Trend line menu,
Triangle pattern, Head and Shoulders, Double Top/Bottom, Elliott Impulse Wave or Elliott Correction Wave from Patterns, and Rectangle, Ellipse, Parallel Channel or Andrews' Pitchfork from Geometric shapes. Trend lines,
Arrow lines, Extended lines, Rays, Fibonacci retracements, Fibonacci Fan, Fibonacci Arcs, Fibonacci Circles, Fibonacci Spiral, Fibonacci Wedge, Gann Fan and Fibonacci Time Zones use two clicks; Fibonacci Channel and Trend-Based Fib Extension use three; Horizontal line, Horizontal Ray, Vertical line and Cross
lines use one click. A Parallel Channel uses three: two baseline points followed
by a width point. Triangle pattern also uses three and draws a closed outline.
Head and Shoulders uses five clicks for the left shoulder, left neckline, head,
right neckline and right shoulder, then draws an open outline and dashed neckline.
Double Top/Bottom uses three clicks for the first extremum, neckline and second
extremum; the chart labels the pattern according to which side of the neckline
contains both extrema and extends the dashed neckline to the right plot edge.
Elliott Impulse Wave uses six chronologically ordered clicks for pivots 0–5,
connecting each pivot and showing its wave number. Out-of-order anchors do not
commit a drawing.
Elliott Correction Wave uses four chronologically ordered clicks for the
correction origin and waves A, B and C, connecting and labeling each pivot.
Andrews' Pitchfork uses three clicks: an origin and two boundary pivots. It draws
a median ray through the pivots' midpoint and two parallel boundary rays.
A vertical line spans the price plot at its UTC time as the
chart pans, zooms or changes price scale. A Cross line adds a full-width price
guide and a full-height time guide at the selected point. Extended lines pass
through two anchors and continue to both visible plot edges; Rays extend to the
right from their first anchor. A Horizontal Ray starts at its anchor and extends
to the right plot edge; Horizontal line spans the full price plot. A Parallel
Channel draws a centerline and two offset boundaries. Create a rectangle or
ellipse by dragging between opposite corners. Escape cancels an unfinished
preview. Use Cursor to select an object, drag its handles to edit anchors or drag
its body to move it. Delete removes the current selection.

Arrow line connects two time/price points and points to the second anchor. The
Arrow marker in Icons remains a single-point symbol. Quick Search can activate
Arrow line with `arrow line` or `directional arrow`.

Polyline adds ordered time/price vertices with successive clicks and previews
the next segment from the last vertex to the pointer. Double-click, touch
double-tap or Enter finishes the open path; Escape cancels it. Brush remains a
freehand pointer stroke. Quick Search can activate Polyline with `polyline` or
`path`.

Curve uses three time/price anchors: start, end and control point. The control
point bends the open Bézier path; drag any handle to adjust it. Quick Search can
activate Curve with `curve` or `quadratic curve`.

Double Curve uses four anchors: two shared endpoints and one control point for
each of its open Bézier paths. Drag either control point to shape its curve, or
move an endpoint to update both paths. Quick Search can activate it with
`double curve` or `paired curve`.

Select a line drawing in Object tree and choose **Settings** to change its line
color and width from 0.5 to 8 CSS pixels. These settings are available for Trend
line, Arrow line, Polyline, Curve, Double Curve, Horizontal line/Ray, Vertical
line, Cross line, Extended line and Ray. Changes can be undone and persist in
saved layouts. Choose Solid, Dashed or Dotted to distinguish line paths; older
layouts and new drawings use Solid by default.
In Object tree settings, enable **Use this style for future drawings of this
type** to reuse that style for later drawings from the same tool in the current
chart instance. Per-tool defaults are saved with chart layouts and restored when
the layout is loaded. **Reset default** clears the override for future drawings
only; it does not change existing lines. Older layouts without saved defaults
restore the built-in style.

Horizontal Ray starts at one time/price anchor and extends to the right plot edge.
Use Horizontal line for a level that spans the full price plot.

Fibonacci retracement draws horizontal levels between two time/price anchors.
It starts with common ratios from 0 through 1, and each object can be configured
with up to 24 levels. Select the drawing in Object tree and choose **Settings**
to edit each level's coefficient, visibility, label and color. Log-scale charts
interpolate levels in logarithmic price coordinates.

Fibonacci Fan uses the first anchor as its origin and draws 38.2%, 50% and 61.8%
rays through interpolated prices at the second anchor time. Each ray extends in
the endpoint's time direction and displays its ratio and target price; log-scale
charts use geometric price interpolation.

Fibonacci Arcs uses two anchors to set an origin and trend direction. It draws
forward semicircular arcs with screen-space radii of 38.2%, 50% and 61.8% of the
anchor distance, and labels each arc at its trend-line intersection with the raw
price. The arcs follow the current chart scale and viewport. Quick Search can
activate the tool with `fib arcs`.

Fibonacci Circles uses the first anchor as the circle center and the second to
set the base radius in screen space. Eleven full circles use ratios 23.6%, 38.2%,
50%, 61.8%, 78.6%, 100%, 161.8%, 261.8%, 361.8%, 423.6% and 461.8% of that
radius; each circle is labeled with its ratio and baseline-intersection price.
Radii follow the active chart scale and viewport. Quick Search can activate the
tool with `fib circles`.

Fibonacci Spiral uses the first anchor as its center and the second as the
initial point and orientation. It draws four clockwise turns, increasing its
screen-space radius by the golden ratio on each quarter-turn. The spiral follows
the active chart scale and viewport. Quick Search can activate the tool with
`fib spiral`.

Fibonacci Wedge uses two anchors for its origin and trend direction. Eleven
forward semicircular levels use ratios 23.6%, 38.2%, 50%, 61.8%, 78.6%, 100%,
161.8%, 261.8%, 361.8%, 423.6% and 461.8%. Each arc spans 45 degrees on either
side of the trend direction; straight boundaries frame a translucent wedge.
Levels follow the active chart scale and viewport. Quick Search can activate the
tool with `fib wedge`.

Brush is a freehand Annotation tool. Press and drag across the price plot to
sample a path in UTC/raw-price coordinates; releasing commits the stroke, and
Escape cancels an unfinished path. A click or stroke shorter than 8 CSS pixels
is ignored. Brush samples stay attached to the chart through pan, zoom and price
scale changes. Use Stay in drawing mode to make another stroke without
reselecting Brush; Quick Search can activate it with `brush` or `freehand`.

Callout uses two points: the first marks the chart location and the second sets
the text box's upper-left corner. After the second point, enter non-empty text in
the dialog to create a box connected to its target; Cancel or empty text leaves
no drawing. Edit the text from Object Tree or drag the box, target or whole
Callout. Quick Search can activate it with `callout` or `label leader`.

Highlighter uses the same freehand mouse/touch gesture and 8 CSS-pixel minimum
as Brush, but renders an 8 CSS-pixel translucent stroke at 35% opacity so chart
data remains visible underneath. It follows the active price scale and can be
moved as one object. Use Stay in drawing mode for successive strokes; Quick
Search can activate it with `highlighter` or `highlight`.

Price Label is a one-click Annotation that shows the selected point's current
price-axis value in a compact box linked to a point marker. Its displayed value
follows the active price-scale mode and precision. Drag the box or marker to move
the anchored price; Quick Search can activate it with `price label` or `price tag`.

Price Note uses two points: the first anchors a price and the second positions a
separate label box. The box always shows the formatted anchor price and can
include an optional note. Saving with an empty note creates a price-only note;
Cancel creates nothing. Edit or clear the note from Object Tree, and move either
anchor or the whole Price Note. Quick Search can activate it with `price note`.

Gann Fan uses two anchors: the first sets the origin and the second calibrates
the 1x1 price/time slope by source-bar distance. It projects 1x8, 1x4, 1x3,
1x2, 1x1, 2x1, 3x1, 4x1 and 8x1 rays to the visible right edge, with ratio and
target-price labels. Log-scale charts calculate the slope in log-price space.
Quick Search can activate the tool with `gann`.

Fibonacci Channel uses three anchors: the first two establish the baseline and
the third sets its signed offset. Parallel levels at 0, 23.6%, 38.2%, 50%, 61.8%,
78.6%, 100%, 161.8% and 261.8% extend to the right plot edge and show ratio and
target price. Levels recalculate in the active price scale; log-scale charts use
log-price space. Quick Search can activate the tool with `fib channel`.

Gann Box uses two opposite corners to define a time/price range. Its border and
grid divide both dimensions into eight sections at 0%, 12.5%, 25%, 37.5%, 50%,
62.5%, 75%, 87.5% and 100%. Time levels use source-bar distance; price levels
follow the active scale, including log-price interpolation. Quick Search can
activate the tool with `gann box` or `gann grid`.

Fibonacci Time Zones uses the two anchors' fractional source-bar distance to
place vertical guides at 0, 1, 2, 3, 5, 8, 13, 21, 34, 55 and 89 intervals.
Zones follow the anchor direction and can project into the blank space to the
right of the latest bar.

Trend-Based Fib Extension projects targets from a three-point swing: place the
impulse start, impulse end, then the pullback point. Default levels at 0, 0.618,
1, 1.618 and 2.618 extend right from the pullback and follow the impulse
direction. Log-scale charts project the impulse distance in log-price space.

Magnet mode offers Off, Weak Magnet and Strong Magnet. Weak Magnet snaps an
anchor to a visible bar's nearest open, high, low or close within 8 CSS pixels;
Strong Magnet snaps regardless of pointer distance. The mode applies when
creating or editing anchors, while moving a drawing body keeps its translation.
Magnet mode is saved with each chart layout and restored when that layout is
loaded. Layouts without a saved mode use Off.
Stay in drawing mode is also saved per layout. Loading restores whether a
committed drawing tool should remain active for the next drawing, but returns
the currently selected tool to Cursor. Layouts without this setting use Off.
Lock all prevents edits and Hide all temporarily hides every drawing. Both
global modes are saved with each chart layout and restore independently from
each drawing's own lock/hidden state; older layouts default both modes to off.
Remove all clears all drawings and pending previews as one undoable action; it
is disabled with an explanation when there are no drawing objects. The Object
tree lists drawings in creation order and provides selection, lock, hide and
remove controls.

Anchors store UTC timestamps and raw prices. Drawings remain attached through
pan/zoom, interval, chart style, theme and price scale changes. They belong to
one mounted chart instance and clear when the symbol or data source changes.
Drawings are not saved automatically across remounts; use **Save chart layout**
to preserve them. Trend lines, rays, horizontal lines, rectangles and ellipses
use default colors and widths; Fibonacci levels have per-level colors. Undo and Redo cover
committed drawing changes, with up to 50 steps per chart. One complete drag
counts as one step. Use Cmd/Ctrl+Z to undo; use Cmd+Shift+Z, Ctrl+Shift+Z or
Ctrl+Y to redo. History is cleared when the symbol/data source changes or a
saved layout loads, and it is not stored across remounts.

## Icon markers

Select **Icons** > **Star**, **Flag**, **Circle** or **Arrow**, then click the
price plot to place a marker at that UTC time and raw price. Turn on **Stay in
drawing mode** to place several markers of the selected type. Markers can be
moved, hidden, locked, deleted, undone/redone and preserved in saved chart
layouts.

## Text annotations

Select **Annotation tools** > **Text**, then click the price plot to choose an
anchor. Enter plain text in the editor and save; line breaks are preserved. Use
the Object tree's **Edit text** action to change a note. Text annotations stay
attached to their UTC time and raw price, can be moved, hidden, locked or removed,
and participate in Undo/Redo and saved chart layouts. Cancel or press Escape in
the editor to discard a new note.

## Keyboard shortcuts

| Input                                   | Context                              | Action                                                                     |
| --------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------- |
| `Escape`                                | A drawing preview is active          | Cancel the unfinished preview                                              |
| `Escape`                                | Polyline or Brush stroke in progress | Cancel the open path                                                       |
| `Escape`                                | Text/Callout/Price Note editor       | Discard a new note                                                         |
| `Escape`                                | Measure tool active                  | Clear the measurement (see [measurement-tools.md](./measurement-tools.md)) |
| `Enter`                                 | Polyline in progress                 | Finish the open path                                                       |
| Double-click / touch double-tap         | Polyline in progress                 | Finish the open path                                                       |
| `Delete`                                | A drawing is selected                | Remove the current selection                                               |
| `Cmd/Ctrl+Z`                            | Any                                  | Undo one committed drawing change (up to 50 steps)                         |
| `Cmd+Shift+Z`, `Ctrl+Shift+Z`, `Ctrl+Y` | Any                                  | Redo one undone drawing change                                             |

## Anchor count per tool

The chart commits each drawing after a fixed number of anchors. The counts below
come from `multiAnchorCount` in `src/components/TradingChart/TradingChart.tsx`
and from the two-click, one-click and drag-based tools in the same file.

| Clicks         | Tools                                                                                                                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1              | Text, Price Label, Horizontal line, Horizontal Ray, Vertical line, Cross line, Anchored VWAP (snapped to the nearest bar), Icon markers (Star, Flag, Circle, Arrow)                                                                     |
| 2              | Trend line, Arrow line, Ray, Extended line, Gann Fan, Fibonacci retracement, Fibonacci Fan, Fibonacci Arcs, Fibonacci Circles, Fibonacci Spiral, Fibonacci Wedge, Fibonacci Time Zones, Fixed Range Volume Profile (two different bars) |
| Press and drag | Rectangle, Ellipse, Gann Box (opposite corners), Brush, Highlighter, Price range                                                                                                                                                        |
| 3              | Parallel Channel, Andrews' Pitchfork, Triangle pattern, Double Top/Bottom, Fibonacci Channel, Trend-Based Fib Extension, Curve                                                                                                          |
| 4              | Elliott Correction Wave, Double Curve                                                                                                                                                                                                   |
| 5              | Head and Shoulders                                                                                                                                                                                                                      |
| 6              | Elliott Impulse Wave                                                                                                                                                                                                                    |
| Unlimited      | Polyline (finish with Enter, double-click or touch double-tap), Callout (2 points + text dialog), Price Note (2 points + text dialog)                                                                                                   |

## Public API surface

The published package exports **no** drawing-specific props, callbacks or types.
All drawing behavior lives inside `<TradingChart />` and its saved layouts. The
only public prop that affects drawings is `layoutStorage`, which controls where
**Save chart layout** writes drawing objects:

```ts
// From src/components/TradingChart/TradingChart.tsx
export interface TradingChartProps {
  // … chart, data and indicator props (see chart-api.md) …
  /** Uses a custom layout store; `null` disables browser layout persistence. */
  layoutStorage?: LayoutStorage | null
}
```

```ts
// From src/components/TradingChart/layouts.ts
export interface ChartLayoutSummary {
  /** Stable identifier used to load or delete this layout. */
  id: string
  /** User-visible layout name. */
  name: string
  /** Last save time in UTC milliseconds. */
  updatedAt: number
}

/** Opaque, versioned JSON content for one saved chart layout. */
export interface ChartLayoutRecord extends ChartLayoutSummary {
  /** Serialized chart-owned settings; storage adapters should treat it as opaque. */
  content: string
}

/** Asynchronous storage used by the chart's save and layout-management controls. */
export interface LayoutStorage {
  /** Return layout metadata for the manager list. */
  list(): Promise<readonly ChartLayoutSummary[]>
  /** Return a saved layout, or null when the id is absent. */
  get(id: string): Promise<ChartLayoutRecord | null>
  /** Store or replace a record using its stable id. */
  save(record: ChartLayoutRecord): Promise<void>
  /** Remove a saved layout by id. */
  delete(id: string): Promise<void>
}
```

`ChartLayoutRecord`, `ChartLayoutSummary` and `LayoutStorage` are re-exported
from the package root (`trading-chart-pro`); see `src/index.ts`. The saved
`content` string is versioned and opaque. Internally it carries the drawing
objects, `magnetMode`, `stayInDrawingMode`, `lockAll`, `hideAll` and the
per-tool line-style defaults, so adapters must persist it verbatim.

There is no imperative ref API for drawings: the drawing tool, selection,
magnet mode and Object tree actions are reachable only through the chart's own
toolbar UI.

### Demo: a chart whose layouts (including drawings) persist in memory

```tsx
import { TradingChart } from 'trading-chart-pro'
import type {
  ChartLayoutRecord,
  ChartLayoutSummary,
  LayoutStorage,
} from 'trading-chart-pro'

const memory = new Map<string, ChartLayoutRecord>()

const layoutStorage: LayoutStorage = {
  async list(): Promise<readonly ChartLayoutSummary[]> {
    return [...memory.values()].map(({ id, name, updatedAt }) => ({
      id,
      name,
      updatedAt,
    }))
  },
  async get(id: string): Promise<ChartLayoutRecord | null> {
    return memory.get(id) ?? null
  },
  async save(record: ChartLayoutRecord): Promise<void> {
    // `record.content` is opaque: store it exactly as received.
    memory.set(record.id, record)
  },
  async delete(id: string): Promise<void> {
    memory.delete(id)
  },
}

export function PersistedChart(): React.ReactElement {
  return <TradingChart layoutStorage={layoutStorage} />
}
```

### Demo: disable layout persistence entirely

```tsx
import { TradingChart } from 'trading-chart-pro'

export function SessionOnlyChart(): React.ReactElement {
  // `null` disables the default localStorage adapter; drawings last for the
  // current mount only.
  return <TradingChart layoutStorage={null} />
}
```

## Internal drawing model

The types below live in `src/components/TradingChart/drawings/types.ts`. They
are **not** exported from the package root; the published `content` blob is the
only supported interchange format. They are documented here for contributors
who work inside the repository and for tests that import them from `src/`.

```ts
/** UTC milliseconds and raw price, independent of the current viewport. */
export interface DrawingAnchor {
  time: number
  price: number
}

export type DrawingLinePattern = 'solid' | 'dashed' | 'dotted'

export interface DrawingStyle {
  color: string
  lineWidth: number
  lineStyle?: DrawingLinePattern
}

/** Per-level settings owned by one Fibonacci retracement object. */
export interface FibonacciLevelConfig {
  coefficient: number
  visible: boolean
  label: string
  /** `null` inherits the drawing object's color. */
  color: string | null
}

export interface DrawingObject {
  id: string
  type: DrawingType
  anchors: readonly DrawingAnchor[]
  style: DrawingStyle
  text?: string
  fibLevels?: readonly FibonacciLevelConfig[]
  locked: boolean
  hidden: boolean
}

export interface DrawingState {
  objects: readonly DrawingObject[]
  selectedId: string | null
  tool: DrawingTool
  stayInDrawingMode: boolean
  magnetMode: DrawingMagnetMode
  lockAll: boolean
  hideAll: boolean
}
```

The tool and type unions, in the same file:

```ts
export type IconMarkerType =
  'starMarker' | 'flagMarker' | 'circleMarker' | 'arrowMarker'
export type PositionDrawingType = 'longPosition' | 'shortPosition'

export type DrawingType =
  | 'trendLine'
  | 'arrowLine'
  | 'polyline'
  | 'curve'
  | 'doubleCurve'
  | 'horizontalLine'
  | 'horizontalRay'
  | 'verticalLine'
  | 'crossLine'
  | 'extendedLine'
  | 'parallelChannel'
  | 'gannBox'
  | 'pitchfork'
  | 'trianglePattern'
  | 'headAndShouldersPattern'
  | 'doubleTopBottomPattern'
  | 'elliottImpulseWave'
  | 'elliottCorrectionWave'
  | 'fibonacciExtension'
  | 'ray'
  | 'rectangle'
  | 'ellipse'
  | 'fibonacciFan'
  | 'fibonacciArcs'
  | 'fibonacciCircles'
  | 'fibonacciSpiral'
  | 'fibonacciWedge'
  | 'brush'
  | 'highlighter'
  | 'callout'
  | 'priceLabel'
  | 'priceNote'
  | 'gannFan'
  | 'fibonacciChannel'
  | 'fibonacciTimeZones'
  | 'fibonacciRetracement'
  | 'text'
  | 'priceRange'
  | 'datePriceRange'
  | 'anchoredVwap'
  | 'fixedRangeVolumeProfile'
  | PositionDrawingType
  | IconMarkerType

export type DrawingTool = 'cursor' | 'measure' | 'zoomIn' | DrawingType

export type DrawingMagnetMode = 'off' | 'weak' | 'strong'

/** Line tools whose color, width and pattern are user-configurable. */
export type LineStyleDrawingType = Extract<
  DrawingType,
  | 'trendLine'
  | 'arrowLine'
  | 'polyline'
  | 'curve'
  | 'doubleCurve'
  | 'horizontalLine'
  | 'horizontalRay'
  | 'verticalLine'
  | 'crossLine'
  | 'extendedLine'
  | 'ray'
>
```

Type-guard helpers exported from the same module:

```ts
export function isLineStyleDrawingType(
  type: string,
): type is LineStyleDrawingType

export function isPositionDrawingType(type: string): type is PositionDrawingType

export function isIconMarkerType(type: string): type is IconMarkerType
```

### Demo: classifying a persisted drawing type (internal API)

```tsx
// Internal module — import inside this repository, not from the package root.
import {
  isIconMarkerType,
  isLineStyleDrawingType,
  isPositionDrawingType,
  type DrawingType,
} from './src/components/TradingChart/drawings/types.js'

export function describeType(type: DrawingType): string {
  if (isLineStyleDrawingType(type)) return 'line tool'
  if (isPositionDrawingType(type)) return 'long/short position'
  if (isIconMarkerType(type)) return 'icon marker'
  return 'other drawing'
}

describeType('trendLine') // 'line tool'
describeType('longPosition') // 'long/short position'
describeType('starMarker') // 'icon marker'
```

## Internal drawing history

Undo/Redo is implemented in `src/components/TradingChart/drawings/history.ts`
(internal only). Each committed change pushes one deep-cloned snapshot; history
holds at most 50 past and 50 future entries.

```ts
export const MAX_DRAWING_HISTORY_ENTRIES = 50

export interface DrawingHistorySnapshot {
  objects: readonly DrawingObject[]
  selectedId: string | null
}

export interface DrawingHistory {
  past: readonly DrawingHistorySnapshot[]
  future: readonly DrawingHistorySnapshot[]
}

/** Create an empty history with no undo or redo entries. */
export function createDrawingHistory(): DrawingHistory

/** Add one pre-change snapshot and start a new branch after Undo. */
export function recordDrawingHistory(
  history: DrawingHistory,
  snapshot: DrawingHistorySnapshot,
): DrawingHistory

/** Move one snapshot from Undo to Redo without changing the current state. */
export function undoDrawingHistory(
  history: DrawingHistory,
  current: DrawingHistorySnapshot,
): { history: DrawingHistory; snapshot: DrawingHistorySnapshot | null }

/** Move one snapshot from Redo back to Undo without changing the current state. */
export function redoDrawingHistory(
  history: DrawingHistory,
  current: DrawingHistorySnapshot,
): { history: DrawingHistory; snapshot: DrawingHistorySnapshot | null }
```

`undoDrawingHistory` returns `snapshot: null` when there is nothing to undo; the
chart then leaves the current objects untouched.

### Demo: bounded undo/redo (internal API)

```tsx
// Internal module — import inside this repository, not from the package root.
import {
  createDrawingHistory,
  recordDrawingHistory,
  undoDrawingHistory,
  type DrawingHistorySnapshot,
} from './src/components/TradingChart/drawings/history.js'

const empty: DrawingHistorySnapshot = { objects: [], selectedId: null }
let history = createDrawingHistory()

history = recordDrawingHistory(history, empty) // one committed change
const result = undoDrawingHistory(history, empty)
history = result.history
result.snapshot // the restored snapshot, or null when `past` was empty
```

## Internal Fibonacci level helpers

`src/components/TradingChart/drawings/fibonacci.ts` (internal only) owns the
retracement defaults used when a Fibonacci object is committed and while the
Object tree settings panel edits levels.

```ts
/** Hard cap on configurable levels per retracement object. */
export const MAX_FIBONACCI_LEVELS = 24

export const DEFAULT_FIBONACCI_RATIOS = [
  0, 0.236, 0.382, 0.5, 0.618, 0.786, 1,
] as const

/** Returns independent settings for the common visible retracement levels. */
export function createDefaultFibonacciLevels(): FibonacciLevelConfig[]

/**
 * Interpolates from the second anchor at ratio 0 to the first at ratio 1.
 * Percent and indexed scales are affine transforms of raw price, so they use
 * the same linear interpolation. Log price uses geometric interpolation.
 * Returns `null` for non-finite inputs or non-positive log-scale prices.
 */
export function calculateFibonacciLevelPrice(
  firstPrice: number,
  secondPrice: number,
  coefficient: number,
  mode: 'regular' | 'percent' | 'indexed100' | 'log',
): number | null
```

### Demo: level price interpolation (internal API)

```tsx
// Internal module — import inside this repository, not from the package root.
import {
  calculateFibonacciLevelPrice,
  createDefaultFibonacciLevels,
} from './src/components/TradingChart/drawings/fibonacci.js'

createDefaultFibonacciLevels()
// [{ coefficient: 0, visible: true, label: '', color: null }, …]

calculateFibonacciLevelPrice(120, 100, 0.5, 'regular') // 110
calculateFibonacciLevelPrice(120, 100, 0.5, 'log') // ≈ 109.5445
calculateFibonacciLevelPrice(-1, 100, 0.5, 'log') // null
```

## Internal line-style defaults

Per-tool **Use this style for future drawings of this type** overrides are
stored as a partial record keyed by `LineStyleDrawingType` and saved inside the
layout `content` blob. The chart falls back to the built-in style when a tool
has no override, and **Reset default** deletes the key without touching
existing objects.
