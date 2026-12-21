# Spec Delta

## ADDED Requirements

### Requirement: Report retryable Datafeed connection errors
When Datafeed readiness, symbol resolution or base-interval validation fails, the chart SHALL show an accessible non-modal connection error with a Retry action. It SHALL not request history, subscribe or substitute synthetic data until connection setup succeeds.

#### Scenario: Report a connection setup failure
- **WHEN** `onReady` or `resolveSymbol` rejects, or the resolved base interval is unsupported
- **THEN** the chart shows a connection error with Retry and issues no history request or subscription

### Requirement: Retry Datafeed connection setup
Activating Retry SHALL repeat readiness and resolution for the current symbol. A successful setup SHALL clear the connection error and start history loading/subscription; a failed retry SHALL keep the error and Retry action available.

#### Scenario: Retry connection successfully
- **WHEN** the user retries and the Datafeed becomes ready and resolves the current symbol
- **THEN** the connection error clears and the chart proceeds to history loading and subscription

#### Scenario: Retry connection fails again
- **WHEN** the retried Datafeed readiness or symbol resolution fails again
- **THEN** the connection error remains visible with Retry available and no history request is made
