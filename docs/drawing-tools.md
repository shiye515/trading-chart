# Drawing tools

## Drawings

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
