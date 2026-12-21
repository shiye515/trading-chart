# Spec Delta

## ADDED Requirements

### Requirement: Public Kagi chart style and reversal option
包根的 ESM 与 CommonJS 声明 SHALL 在 `ChartStyle` 中包含 `'kagi'`，并将 `TradingChartProps.kagiReversalPercent` 暴露为可选 number。

#### Scenario: 两种模块模式下类型检查 Kagi
- **WHEN** 包使用者将 `chartStyle: 'kagi'` 和可选的 `kagiReversalPercent` 传给 `TradingChart`
- **THEN** 两个属性均通过 ESM 与 CommonJS 声明的类型检查
