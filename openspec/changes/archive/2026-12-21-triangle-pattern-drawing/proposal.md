# Proposal

## Why

绘图工具栏中的 Patterns 目前不可用，用户无法标记基本的三点形态。新增 Triangle pattern 后，用户可用图表时间和价格锚点创建可编辑的三角形图形。

## What Changes

- 启用 Patterns 菜单并提供 Triangle pattern 工具。
- 通过三次点击创建闭合三角形，支持选择、编辑、历史记录和布局保存。
- 将新绘图类型接入对象树与图表持久化。
- 为 npm 包新增 minor changeset；不增加组件属性或更改包清单。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：启用 Patterns 并增加 Triangle pattern 绘图行为。

## Impact

影响绘图类型、放置逻辑、渲染、命中测试、布局校验、工具栏、README 和单元测试；不新增依赖。

## Non-Goals

- 自动检测图表形态或生成注释。
- 谐波形态或多形态菜单。
- 三角形填充、标签或提醒。
