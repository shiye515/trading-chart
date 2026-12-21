# Spec Delta

## ADDED Requirements

### Requirement: Surface retryable Datafeed history errors
When a Datafeed `getBars` request rejects or returns an invalid history page, the chart SHALL show an accessible non-modal error message and a Retry action. Valid bars already loaded SHALL remain visible and interactive; no synthetic/demo data SHALL replace the failed result. The error SHALL clear after a successful retry.

#### Scenario: Report an initial history failure
- **WHEN** the initial `getBars` request rejects or returns an invalid page
- **THEN** the chart shows an accessible history error with Retry and does not substitute synthetic data

#### Scenario: Preserve partial history after a page failure
- **WHEN** a later history page fails after valid bars are loaded
- **THEN** existing bars remain visible and the chart displays an accessible retryable error

#### Scenario: Retry a failed history page
- **WHEN** the user activates Retry and `getBars` returns a valid page
- **THEN** the requested bars are merged, the error clears and normal paging may resume without duplicate bars

#### Scenario: Keep a failed retry visible
- **WHEN** a retry request rejects or returns another invalid page
- **THEN** the error remains visible with Retry available and loaded valid bars remain unchanged
