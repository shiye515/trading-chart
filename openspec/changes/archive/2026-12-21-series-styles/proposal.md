# Proposal

## Why

当前图表只能画普通蜡烛，顶栏样式按钮不可用。用户需要在同一历史窗口内查看价格趋势、振幅与平滑走势。

## What Changes

- 启用样式菜单，提供参考页实测的 13 种表现形式，默认保留普通蜡烛。
- 将样式选择、价格范围、图例、十字光标和最新价联动，保留时间窗口。
- 添加 `ChartStyle` 类型和 `chartStyle`、`defaultChartStyle`、`onChartStyleChange` 可选属性。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart` 扩展主序列绘制和成交量叠加，启用顶栏图表样式控件。

## Impact

`@shiye515/trading-chart` 公开 API 向后兼容扩展，新增 minor changeset。发布清单和依赖不变。涉及画布、主题、工具栏、图例、测试与 README。

## Non-Goals

价格轴模式、样式设置对话框、收藏、指标、绘图及数据源留给后续变更。
