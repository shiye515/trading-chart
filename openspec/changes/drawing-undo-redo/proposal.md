# Proposal

## Why

顶栏的 Undo 和 Redo 仍不可用；绘图只能手工修复或删除。随着绘图类型和 Fib 级别设置增加，提供可预测的绘图历史可以降低误操作成本，并补齐图表编辑的核心交互。

## What Changes

- 启用 Undo/Redo 顶栏按钮，并支持 `Ctrl/Cmd+Z` 撤销、`Ctrl/Cmd+Shift+Z` 或 `Ctrl+Y` 重做。
- 为已提交的绘图对象变更维护每图表实例的内存历史，最多保留 50 步。创建、删除、清除全部、单对象锁定/隐藏、锚点/主体移动和 Fib 级别保存均各记一步；一次拖动只记一步。撤销后发生新变更时清空 Redo 分支。
- 品种/数据源切换与加载布局时清空历史。仅选择对象、切换工具、预览、全局锁定/隐藏、平移缩放、样式、指标和主题变化不进入绘图历史。
- Package：`@shiye515/trading-chart`；不改公开 API、manifest 或依赖，新增 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：启用绘图对象 Undo/Redo，并规范历史边界、按钮状态和键盘快捷键。

## Impact

影响绘图状态更新、拖动手势、顶栏按钮和键盘处理、测试与 README；撤销快照仅存在于当前图表实例，不随布局持久化。

## Non-Goals

- 不对图表视野、价格轴、周期、样式、主题、指标或数据源配置提供通用 Undo/Redo。
- 不恢复跨品种/数据源或布局加载前的绘图历史。
