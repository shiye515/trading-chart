# Proposal

## Why

图表样式菜单已有 Renko 和 Line Break 等价格驱动样式，但没有 Kagi，无法覆盖 Advanced Charts 常见的反转线图。

## What Changes

- 新增 `kagi` 图表样式和可选 `TradingChartProps.kagiReversalPercent`；默认反转阈值为 1%，有效范围为 0.1–50%，无效值回退到 1%。
- Kagi 根据源收盘价跟踪趋势极值；反向移动达到配置百分比时切换方向，并在突破前一摆动高/低点时切换 Yang/Yin 线宽。
- 保留源 bar 时间槽与原始 OHLCV；指标、Datafeed 和源数据不变。README、ESM/CommonJS 类型测试和 minor changeset 随之更新。
- `@shiye515/trading-chart` 公共 API 增量更新；不改 published manifest 或增加依赖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：提供 Kagi 样式、反转规则与时间轴对齐行为。
- `packaging/npm-package`：公开 `ChartStyle.kagi` 和 `kagiReversalPercent` 类型。

## Impact

影响样式菜单、源数据转换、Canvas renderer、价格范围、ChartStyle/TradingChartProps 类型、测试、README 和 minor changeset。

## Non-Goals

- Point & Figure 或其他价格驱动图表类型。
- 传统绝对价格与 ATR 反转阈值模式；本 change 只实现百分比阈值。
- 修改源 bars、Datafeed 请求、指标输入或价格轴模式语义。
