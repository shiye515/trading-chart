# Proposal

## Why

现有 Icons 中的 Arrow 是单点标记，缺少能表达方向、连接两个行情位置的箭线。Arrow line 可用来标注价格走势或图表特征。

## What Changes

- 在 Line drawing tools 和 Quick Search 中新增 `Arrow line`，与 Icons 中的 Arrow marker 区分。
- 使用两个相距至少 2 CSS px 的 UTC/原始价格锚点；第一点为箭线起点，第二点为箭头尖端。放置首点后预览跟随指针，第二次点击确认且不改变当前视野。
- 支持端点编辑、整体移动、锁定/隐藏/删除、Undo/Redo、布局持久化和品种/数据源清理。
- 更新 README 并新增 minor changeset。包名仍为 `@shiye515/trading-chart`，不改变 public API、manifest 或依赖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增双锚点 Arrow line 绘图行为，并与 Icons 中的 Arrow marker 区分。

## Impact

影响 DrawingType、line menu/icon、Quick Search、预览与提交、renderer、hit-testing、Object Tree、layout validation、测试、README 和 changeset。

## Non-Goals

- 价格标签、统计面板、延伸射线或可配置箭头样式。
- 不改变 public API 或依赖。
