# Spec Delta

## ADDED Requirements

### Requirement: Controlled and observable symbol selection
`TradingChart` SHALL accept optional `onSymbolChange(symbol)`. When both `symbol` and `onSymbolChange` are supplied, search selections, synchronized grid requests and layout restores SHALL call the callback and the displayed symbol SHALL remain controlled by `symbol` until the prop changes. Without that pair, selections SHALL update locally; when a callback is supplied alone, it SHALL report the selected symbol. External `symbol` prop changes SHALL override local selection without calling the callback.

#### Scenario: Controlled symbol search
- **WHEN** a chart has `symbol="DEMO"` and `onSymbolChange`, and the user selects ALT
- **THEN** `onSymbolChange("ALT")` is called while the chart continues displaying DEMO until the prop updates

#### Scenario: Uncontrolled symbol selection with notification
- **WHEN** a chart has no controlled `symbol` and the user selects ALT with `onSymbolChange` supplied
- **THEN** the chart switches locally to ALT and reports ALT through the callback

#### Scenario: External symbol prop overrides local selection
- **WHEN** the parent changes the `symbol` prop after a local or linked selection
- **THEN** the chart displays the new prop symbol and does not call `onSymbolChange` for that prop update

#### Scenario: Controlled grid receiver
- **WHEN** a controlled chart receives a symbol through `syncSymbol`
- **THEN** it calls `onSymbolChange` and waits for the parent prop update before changing its displayed symbol

#### Scenario: Controlled layout restore
- **WHEN** a saved chart layout requests a different symbol from a controlled chart
- **THEN** it calls `onSymbolChange`, fails without partially applying the layout, and can be retried after the parent updates `symbol`
