# Spec Delta

## ADDED Requirements

### Requirement: Report Datafeed live stream status
`subscribeBars` SHALL accept an optional fourth status callback reporting `connected` or `disconnected`. A synchronous subscription throw SHALL be treated as disconnected. Existing implementations without the callback SHALL remain compatible; a subscription call that returns normally SHALL be treated as connected.

#### Scenario: Report stream status with and without callback
- **WHEN** a Datafeed reports stream status through the callback, or an existing implementation returns without providing it
- **THEN** the chart reflects the reported status, or treats a normal return as connected

### Requirement: Retry a disconnected Datafeed stream
When the primary live stream is disconnected, the chart SHALL show an accessible non-modal warning and a Retry live updates action. Loaded bars SHALL remain visible. Retry SHALL replace the current subscription for the same symbol without re-requesting history, use a new unique subscriber id, and ignore stale status events from the replaced subscription.

#### Scenario: Show stream disconnection without hiding history
- **WHEN** the active Datafeed reports `disconnected` or `subscribeBars` throws
- **THEN** the chart shows a retry action and retains loaded historical bars

#### Scenario: Retry the current stream
- **WHEN** the user retries live updates and the new subscription reports `connected`
- **THEN** the warning clears, the new subscription becomes active and loaded history is unchanged

#### Scenario: Retry fails or old status arrives
- **WHEN** the new subscription throws/reports `disconnected`, or the old subscription later reports a status
- **THEN** the warning remains for the current stream and stale status does not replace current state
