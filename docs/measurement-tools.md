# Measurement tools

## Measure

Select **Measure** in the left toolbar and drag between two points in the price
plot. The pinned range stays attached to its UTC time and raw-price anchors as
the chart pans, zooms or resizes. Its label shows the signed price move,
percentage change, bars crossed and elapsed time; feeds with `minMove` and
`priceScale` metadata also show tick distance. A new drag replaces the current
measurement. Press Escape or choose another tool to clear it. Measurements are
temporary and are not included in drawings, undo history or saved layouts.

## Price range

Select **Prediction and measurement tools** > **Price range**, then drag between
two points in the price plot. The persistent range displays the signed price
change, percentage change, bars crossed and elapsed time. It remains anchored to
its UTC time and raw-price coordinates, can be moved or edited with Cursor, and
is included in Undo/Redo and saved chart layouts. A click or drag narrower than
8 CSS pixels in either direction does not create a range.

## Date and Price Range

Select **Prediction and measurement tools** > **Date and Price Range**, then
drag opposite corners over the price plot. The persistent box reports UTC date
bounds, lower and upper prices, bars crossed and the absolute price span. Use
Cursor to move the box or edit a corner; it participates in Undo/Redo and saved
chart layouts. This displays interval bounds, while Price range reports a signed
price move and Measure remains a temporary overlay.

## Anchored VWAP

Select **Prediction and measurement tools** > **Anchored VWAP**, then click a
bar in the price plot. The drawing snaps to the nearest bar and plots cumulative
HLC3 weighted by volume from that bar through the latest loaded bar. Its label
shows the latest value. Drag the curve to move its anchor to another bar; the
drawing participates in Undo/Redo and saved chart layouts.

## Fixed Range Volume Profile

Select **Prediction and measurement tools** > **Fixed Range Volume Profile**,
then click two different bars in the price plot to choose the inclusive time
range. The persistent drawing shows an OHLCV-estimated volume-at-price profile,
its point of control and a 70% value area. It follows the raw primary bars and
current price scale, and participates in endpoint editing, Undo/Redo and saved
chart layouts. The profile estimates volume uniformly across the price rows
intersected by each bar; it does not reconstruct trade-level volume.

## Long and Short Position

Select **Prediction and measurement tools** > **Long position** or **Short
position**, then drag from the entry price toward the stop level. Long positions
require the stop below entry; short positions require it above entry. The tool
draws separate risk and reward zones and derives a target at a fixed 2:1
risk/reward ratio. Its label reports the risk and target distances and percentages;
it does not estimate account-sized P&L. Drag the entry/stop handles or the body to
adjust the plan. Positions are drawings and are included in Undo/Redo and saved
chart layouts.
