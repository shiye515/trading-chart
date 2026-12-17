# Proposal

## Why

当前图表已有品种、价格轴和周期的基础状态，但搜索、设置、指标、对象管理和日期跳转入口仍不可用。增加统一的对话框壳与可工作的品种搜索、设置和日期定位，为随后的指标与绘图阶段提供经键盘可操作的入口。

## What Changes

- 启用品种搜索，连接当前 datafeed 的符号搜索与解析，替换品种后读取新历史。
- 提供四标签的图表设置；已支持设置即时生效，其余项目明确显示为后续能力。
- 新增指标选择器及对象树的可访问空状态，并保留尚未接入指标/绘图的占位行为。
- 启用日期和时间跳转，定位到当前历史覆盖范围内的最近 K 线。
- 公开 API 不变，使用现有 feed 方法，增加 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：更新顶栏对话框入口、品种数据切换、用户设置、跳转、指标与对象列表的可观察行为。

## Impact

影响 `TradingChart` 外壳与属性、feed 生命周期、菜单/对话框组件、测试、README 和 `.changeset/`。无新增依赖；`@shiye515/trading-chart` 不增加公开属性。

## Non-Goals

不实现指标计算、绘图创建与编辑、多图布局持久化或搜索第三方网络服务。指标定义在后续 `indicators` 变更；绘图对象在 `drawings` 变更。
