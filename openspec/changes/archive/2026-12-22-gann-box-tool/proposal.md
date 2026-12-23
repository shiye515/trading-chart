# Proposal

## Why

当前 Geometric shapes 菜单已有 Rectangle、Ellipse、Parallel Channel 和 Pitchfork，但没有 Gann Box。Gann Box 用一个价格区间和时间区间显示周期网格，是补齐常用 Gann 绘图能力的下一步。

## What Changes

- 在 Geometric shapes 与 Quick Search 中新增 `Gann Box`。
- 用两个相对角 UTC/raw-price 锚点绘制方框；在时间和价格方向按八等分显示 0、12.5%、25%、37.5%、50%、62.5%、75%、87.5% 与 100% 网格线和标签。
- 时间分区按源 K 线 index，价格分区按活动价格轴模式计算；log 模式使用 log-price space。
- 支持预览、选择、编辑、主体移动、锁定/隐藏、history、layout persistence 和品种/数据源清理。
- 更新 README 并为用户可见的 package 功能添加 minor changeset。`@shiye515/trading-chart` 不新增公开 prop/type、manifest 字段或依赖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Gann Box 网格绘图与生命周期行为。

## Impact

影响几何形状菜单、drawing type、Gann Box 网格几何、renderer、hit-testing、Quick Search、Object Tree、layout/history、测试、README 和 changeset。

## Non-Goals

- 对角 Gann angle rays、可自定义 levels 或设置面板。
- Gann Square、Gann Square Fixed、其它 Fibonacci/Gann 绘图工具或公开 DrawingTool API。
