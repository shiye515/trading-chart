# Proposal

## Why

线对象支持独立调整颜色、线宽和线型，但连续创建同类线对象时需要重复设置。为常用线工具保存本次图表会话的默认样式，可以减少重复操作，同时保留每个既有对象的独立设置。

## What Changes

- 在 Object Tree 的线样式编辑器中增加“用于此工具后续绘图”选项。仅勾选并保存时，将完整线样式设为同类线工具在当前 TradingChart 实例中的默认值。
- 之后新提交的同类型线对象使用该默认值；现有对象不受影响。提供清除该工具覆盖值的操作，恢复内置主题颜色、线宽和实线默认值。
- 默认值只在当前组件实例生命周期内有效，不进入 Undo/Redo 或布局。
- 更新 README 并新增 minor changeset。包名保持 `@shiye515/trading-chart`，不修改 public API 或 package manifest。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：支持保存和清除线工具的会话级默认样式。

## Impact

影响 Object Tree 线样式编辑器、TradingChart 绘图创建流程、相关测试、README 和 changeset。已有绘图对象与布局 schema 不变。

## Non-Goals

- 修改已经放置的绘图对象。
- 跨组件实例、页面刷新、品种、布局持久化默认值。
- Brush、Highlighter、标记、形状、仓位和注释的样式默认值。
