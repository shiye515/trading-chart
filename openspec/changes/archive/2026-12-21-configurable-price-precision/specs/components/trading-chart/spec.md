# Spec Delta

## ADDED Requirements

### Requirement: Override displayed price precision
`TradingChart` SHALL accept optional `pricePrecision`, an integer from 0 through 10 inclusive. When supplied, all displayed primary-price labels SHALL use exactly that many digits after the decimal point, including price-axis labels, the latest-price tag, OHLC legend values, price differences and crosshair price labels. When omitted, the chart SHALL retain its existing automatic precision derived from the tick step. The option SHALL NOT change raw prices, scale calculations or callback values.

#### Scenario: Use a configured precision
- **WHEN** `pricePrecision` is set to 3
- **THEN** displayed primary prices use exactly three fractional digits throughout the chart

#### Scenario: Preserve automatic precision by default
- **WHEN** `pricePrecision` is omitted
- **THEN** displayed prices continue using the current tick-step-derived precision

#### Scenario: Preserve raw values
- **WHEN** a configured precision rounds a displayed label
- **THEN** chart data and callback price values retain their original numeric precision

#### Scenario: Reject invalid precision values
- **WHEN** `pricePrecision` is negative, greater than 10, fractional or non-finite
- **THEN** the chart falls back to automatic precision and remains usable
