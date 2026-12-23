# Proposal

## Why

现有绘图工具可画直线、圆弧或自由手绘，但缺少由用户控制弯曲程度的平滑曲线。Curve 可标注圆弧形转折和抛物线走势。

## What Changes

- 在 Lines 菜单和 Quick Search 中新增 `Curve`，与 Fibonacci Arcs、Brush 和 Polyline 区分。
- 使用三个 UTC/原始价格锚点：起点、终点和控制点；第三点确定二次 Bézier 曲线的弯曲方向和幅度。放置过程中预览，第三点提交曲线；Escape 取消。
- 支持编辑三个锚点、整体移动、锁定/隐藏/删除、Undo/Redo、布局持久化和品种/数据源清理。
- 更新 README 并新增 minor changeset。包名仍为 `@shiye515/trading-chart`，不改变 public API、manifest 或依赖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增三锚点可编辑 Curve 绘图行为。

## Impact

影响 DrawingType、Lines 菜单/icon、Quick Search、三锚点放置、曲线 geometry、renderer、hit-testing、Object Tree、layout validation、测试、README 和 changeset。

## Non-Goals

- Double Curve、填充/延伸、可配置线型或其他样式属性。
- 修改 public API 或依赖。
