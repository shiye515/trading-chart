# Proposal

## Why

当前 drawing toolbar 有 Fibonacci Fan、Channel 和 Time Zones，但缺少常用的 Fibonacci Arcs（Fib Speed Resistance Arcs）工具。它可用同一条趋势基线显示不同距离上的弧形支撑/阻力参考。

## What Changes

- 在 Fibonacci 工具区和 Quick Search 新增 `Fibonacci Arcs`。
- 用两个 UTC/raw-price 锚点定义起点和趋势方向；绘制半径为锚点显示距离 38.2%、50% 和 61.8% 的前向弧，并标注 ratio 与趋势线交点价格。
- 支持预览、编辑、移动、命中测试、锁定/隐藏、history、layout persistence 和品种/数据源清理。
- 为 `@shiye515/trading-chart` 增加 minor changeset 并更新 README；不新增公开 prop/type、manifest 字段或依赖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Fibonacci Arcs 绘图入口、弧线几何和生命周期行为。

## Impact

涉及 toolbar、drawing type、弧线几何、renderer、hit-testing、Quick Search、Object Tree、layout/history、测试、README 和 changeset。

## Non-Goals

- 用户自定义 ratio/颜色的设置面板。
- Fibonacci Spiral、Wedge、Speed Resistance Fan 或其它 Gann/Fibonacci 工具。
