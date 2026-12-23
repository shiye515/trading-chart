# Proposal

## Why

Curve produces one smooth path. Users also need a paired pair of adjustable curves to frame a channel or show two rounded boundaries around a move.

## What Changes

- 在 Lines 菜单和 Quick Search 中新增 `Double Curve`，复用 Curve 的二次 Bézier 几何。
- 使用四个 UTC/原始价格锚点：两个共享端点和两个独立控制点；分别绘制两条开放曲线。放置第四点后提交，支持编辑四个锚点和整体移动。
- 遵守现有 lock/hide/delete/Undo/Redo/layout/source cleanup 生命周期。
- 更新 README 并新增 minor changeset。包名仍为 `@shiye515/trading-chart`，不改变 public API、manifest 或依赖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增四锚点 Double Curve 绘图行为。

## Impact

影响 DrawingType、Lines 菜单/icon、Quick Search、四锚点放置、曲线 geometry、renderer、hit-testing、Object Tree、layout validation、测试、README 和 changeset。

## Non-Goals

- 两曲线之间的填充、延伸、样式设置或其他预测工具。
- 修改 public API 或依赖。
