# Spec Delta

## MODIFIED Requirements

### Requirement: Override displayed price precision
`TradingChart` SHALL accept `pricePrecision` (integer 0–10). A valid explicit value SHALL control all primary-price labels. Otherwise, raw-price labels SHALL use valid resolved `minMove / priceScale` precision when representable in 0–10 digits; percent/indexed axis labels SHALL use visible tick-step precision. Without usable metadata, automatic precision SHALL retain the existing tick-step behavior. Formatting SHALL NOT alter raw data, scale calculations or callbacks.

#### Scenario: Use a configured precision
- **WHEN** `pricePrecision` is set to 3
- **THEN** displayed primary prices use exactly three fractional digits throughout the chart

#### Scenario: Use symbol minimum tick precision
- **WHEN** `pricePrecision` is omitted and a resolved symbol has `minMove=1` and `priceScale=1000`
- **THEN** raw prices and price differences display three fractional digits in the legend, regular/log price labels and crosshair; percent/indexed axis labels retain automatic scale-step precision

#### Scenario: Preserve automatic precision by default
- **WHEN** `pricePrecision` and valid `minMove`/`priceScale` metadata are omitted
- **THEN** displayed prices continue using the existing automatic precision derived from the tick step

#### Scenario: Preserve raw values
- **WHEN** a configured or metadata-derived precision rounds a displayed label
- **THEN** chart data and callback price values retain their original numeric precision

#### Scenario: Reject invalid precision values
- **WHEN** `pricePrecision` is negative, greater than 10, fractional or non-finite
- **THEN** the chart falls back to automatic precision and remains usable
