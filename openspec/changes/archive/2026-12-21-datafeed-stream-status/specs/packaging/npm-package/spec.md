# Spec Delta

## ADDED Requirements

### Requirement: Public Datafeed stream status type
The package root's ESM and CommonJS declarations SHALL export `DatafeedStreamStatus` as `'connected' | 'disconnected'` and expose the optional fourth `onStatus` callback on `Datafeed.subscribeBars`.

#### Scenario: Typecheck stream status callback in both module modes
- **WHEN** a package consumer supplies an `onStatus` callback and handles both status values
- **THEN** the callback and `DatafeedStreamStatus` typecheck through ESM and CommonJS declarations
