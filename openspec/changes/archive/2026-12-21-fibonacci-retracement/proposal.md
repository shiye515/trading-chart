# Proposal

## Why

左侧工具栏已有 Fibonacci retracement 入口但仍禁用，当前绘图内核只实现四种基础图元。启用完整可配置的 Fib 回撤线，可补齐高级图表中醒目的分析工具，并让级别配置随对象和已保存布局保留。

## What Changes

- 启用 Fibonacci retracement：两个时间/价格锚点创建，显示预览、比例线和标签；支持命中、选择、移动、锁定、隐藏和删除。
- 每个 Fib 对象最多配置 24 个级别；每级可编辑系数、显隐、标签文本和颜色。对象树提供 Settings 入口打开可访问的级别编辑器；布局保存/加载保留级别设置。
- Quick Search 提供 Fibonacci retracement 绘图命令。新建对象使用常见预设比例 `0`、`0.236`、`0.382`、`0.5`、`0.618`、`0.786`、`1`；更多槽位可添加或调整。精确 v32 初始可见级别尚未从官方资料确认。
- Package：`@shiye515/trading-chart`；`DrawingType` 为内部类型，不新增公开 API、manifest 字段或依赖；新增 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：启用 Fibonacci retracement 并规范级别编辑、绘制、对象管理、Quick Search 和布局持久化。

## Impact

影响绘图模型、渲染/命中测试、布局序列化、左侧工具栏、对象树、Quick Search、单元测试、README 和 `.changeset/`。

## Non-Goals

不实现其他 Gann/Fibonacci 工具（通道、扩展、时间区等），不实现形态、标注或图标工具；不增加公开绘图配置 API，也不连接外部服务。
