# Spec Delta

## ADDED Requirements

### Requirement: Configure Ichimoku Cloud periods
The built-in Ichimoku Cloud SHALL provide conversion, base, span B and displacement lengths. Their default values SHALL be 9, 26, 52 and 26 bars respectively.

#### Scenario: Default and editable lengths
- **WHEN** Ichimoku Cloud is added with defaults or its four inputs are changed
- **THEN** the chart uses lengths 9/26/52/26 by default and recalculates the five lines from the selected lengths

### Requirement: Calculate Ichimoku Cloud lines
Tenkan-sen and Kijun-sen SHALL equal the midpoint of the highest high and lowest low in their respective trailing windows. Senkou Span A SHALL equal the midpoint of Tenkan-sen and Kijun-sen; Senkou Span B SHALL equal the midpoint of the highest high and lowest low over the span B window. Chikou Span SHALL use the current close. Incomplete or invalid OHLC windows SHALL produce no value for the affected line.

#### Scenario: Midpoint line calculation
- **WHEN** a complete valid OHLC window is available
- **THEN** each Tenkan, Kijun and Span B value is the midpoint between that window's highest high and lowest low, and Span A is the midpoint of Tenkan and Kijun

#### Scenario: Warm-up and invalid data
- **WHEN** the required trailing window is incomplete or contains invalid OHLC
- **THEN** the affected line has no value until a complete valid window is available

### Requirement: Render Ichimoku Cloud with displaced lines
Ichimoku Cloud SHALL overlay the price plot with Tenkan-sen and Kijun-sen at their source bar positions, Senkou Spans A and B displaced forward by the configured number of bars, and Chikou Span displaced backward by that number of bars. The area between the Senkou spans SHALL be filled with a bullish color when Span A is at or above Span B and a bearish color otherwise. Rendering SHALL clip to the existing plot and SHALL NOT add bars, change the viewport or alter the shared price scale.

#### Scenario: Render the cloud and conversion/base lines
- **WHEN** Ichimoku Cloud has valid values in the visible range
- **THEN** Tenkan and Kijun align to their source bars and the cloud is filled between the forward-shifted Senkou lines according to their relative values

#### Scenario: Render the lagging close line
- **WHEN** a valid close has a chart position after applying the backward displacement
- **THEN** Chikou Span is drawn at that earlier bar position and omitted when the projected position is before loaded history

#### Scenario: Clip projections at the plot edges
- **WHEN** a displaced line or cloud extends beyond the current plot
- **THEN** only the portion inside the plot is drawn and the chart's loaded bars and viewport remain unchanged
