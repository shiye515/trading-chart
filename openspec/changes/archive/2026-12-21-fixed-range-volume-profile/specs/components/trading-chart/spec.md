# Spec Delta

## ADDED Requirements

### Requirement: Create a Fixed Range Volume Profile drawing
The chart SHALL provide `Fixed Range Volume Profile` as a persistent drawing tool. Two plot clicks SHALL define the inclusive start/end bar times; the order of clicks SHALL not affect the range. The drawing SHALL display the raw OHLCV volume-at-price estimate, up/down volume, POC and 70 percent value area for the selected bars. A single click, two clicks on the same bar or a range with no valid positive volume SHALL not create a drawing.

#### Scenario: Select a fixed bar range
- **WHEN** the user selects Fixed Range Volume Profile and clicks two different bars
- **THEN** a profile is created from every raw primary bar between those bar times inclusive, with no viewport change

#### Scenario: Reject an incomplete or empty range
- **WHEN** the user clicks only once, clicks one bar twice or selects bars with no valid positive volume
- **THEN** no profile drawing is committed

### Requirement: Keep fixed profile data and placement coherent
The profile SHALL use raw primary OHLCV regardless of transformed candle style. Its horizontal placement SHALL remain anchored to the selected time range; its price rows SHALL use the current chart price mapping. Data, interval or session changes SHALL recalculate the bins for the same time range; if an endpoint is no longer available, the drawing SHALL remain saved but display no profile until valid bars overlap its range.

#### Scenario: Recalculate after chart data changes
- **WHEN** bars, interval or session changes while the drawing remains
- **THEN** profile bins are recalculated from raw bars in its fixed inclusive time range and the chart viewport is unchanged

#### Scenario: Preserve a range outside loaded history
- **WHEN** the fixed range has no currently loaded overlapping bars
- **THEN** the drawing remains in its saved location without rendering invalid bins or changing chart scales

### Requirement: Edit and persist fixed profile drawings
A fixed profile SHALL follow standard drawing selection, movement, endpoint editing, lock/hide, delete, Undo/Redo, object tree and layout save/load behavior. Moving or editing either endpoint SHALL update the fixed bar range and recalculate its profile. Symbol/data-source changes SHALL clear it with other chart-local drawings.

#### Scenario: Edit and restore a profile
- **WHEN** the user moves or edits an endpoint, undoes/redoes the change, or saves and reloads a layout
- **THEN** the fixed range, drawing state and recalculated profile are preserved according to the drawing history/layout operation

#### Scenario: Clear on symbol/source change
- **WHEN** the chart changes symbol or data source
- **THEN** the fixed profile drawing is removed with other chart-local drawings
