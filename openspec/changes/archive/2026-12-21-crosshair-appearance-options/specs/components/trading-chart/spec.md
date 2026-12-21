# Spec Delta

## ADDED Requirements

### Requirement: 可配置十字光标颜色
`TradingChart` SHALL accept optional `crosshairColor`. 未提供时 SHALL 使用当前主题的十字光标颜色。该属性只影响本地十字光标线与同步竖线，不得改变轴标签和 callback 数值。

#### Scenario: 默认使用主题色
- **WHEN** `crosshairColor` 未提供
- **THEN** 十字光标线使用当前主题颜色

#### Scenario: 使用自定义颜色
- **WHEN** 使用者提供 `crosshairColor`
- **THEN** 本地和同步十字光标线使用该颜色，轴标签和 callback 数值不变

### Requirement: 可配置十字光标线型
`TradingChart` SHALL accept optional `crosshairLineStyle`，取值为 `solid`、`dashed` 或 `dotted`。未提供或运行时值无效时 SHALL 使用 `dashed`。该属性 SHALL 同时作用于本地横/竖线与同步竖线，不得改变十字光标映射、标签或 callback 数值。

#### Scenario: 默认使用虚线
- **WHEN** `crosshairLineStyle` 未提供
- **THEN** 本地与同步十字光标线保持虚线

#### Scenario: 使用自定义线型
- **WHEN** 使用者提供 `solid` 或 `dotted`
- **THEN** 本地和同步十字光标线使用指定线型，标签和 callback 数值不变

#### Scenario: 无效线型回退
- **WHEN** 运行时传入支持范围以外的线型
- **THEN** 十字光标线回退为虚线
