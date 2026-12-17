# Proposal

## Why

当前图表只能接收整组数据或使用各周期独立的静态演示序列。接入实时行情需要稳定的品种、历史分页和订阅契约，让不同周期可以核对同一批分钟数据。

## What Changes

- 新增可选 `datafeed` 和六方法接口，提供品种元数据、历史增量、实时快照与独立退订。
- 由组件将一分钟数据汇总为全部 16 个周期，提供显式启用的离线合成 feed。
- 维持 `data` 优先和无参数演示，区分切换数据集与同一数据集内更新。

### Non-Goals

不实现搜索对话框、交易时段日历、时区选择、网络适配器或第三方协议兼容层。不改菜单、样式、价格轴交互或默认演示数据。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart` 扩展数据来源与图例，新增 feed 契约、聚合和生命周期行为。

## Impact

`@shiye515/trading-chart` 公开 API 新增属性、类型与 `createSyntheticDatafeed()`，发布清单、依赖及入口路径不变。涉及组件、包根导出、测试、英文使用说明与 changeset。
