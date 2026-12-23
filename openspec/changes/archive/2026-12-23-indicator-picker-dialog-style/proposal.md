# Proposal

## Why

Indicators 选择弹窗虽然使用统一 Dialog 容器，但搜索列表仍呈现浏览器默认按钮外观，和图表其他菜单、弹窗的主题、间距与交互状态不一致。补齐指标行的主题化样式，让该弹窗在明暗主题与窄屏下都融入同一套图表界面。

## What Changes

- 为指标选择器的结果列表、指标名称与叠加/副图分类增加统一的主题化行样式及悬停、键盘焦点状态。
- 让选择弹窗的结果列表在窄屏内保持可读、可滚动，搜索输入和空状态继续使用通用 Dialog 样式。
- 保持指标搜索、选择和图表行为不变；新增 patch changeset。

## Capabilities

### New Capabilities
- 无。

### Modified Capabilities
- `components/trading-chart`：增加指标选择弹窗在主题、结果行和窄屏下的视觉一致性要求。

## Impact

影响 `src/components/TradingChart/styles.ts`、指标选择器样式测试和 `openspec/specs/components/trading-chart/spec.md`；不改变 `@shiye515/trading-chart` 的公开 API、manifest 或依赖。添加 patch changeset。

## Non-Goals

不改指标选择器的搜索/键盘语义、指标计算、指标模板管理弹窗，也不重设计其他图表弹窗。
