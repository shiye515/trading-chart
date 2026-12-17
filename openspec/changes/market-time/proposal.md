# Proposal

## Why

目前所有时间标签固定使用 UTC，行情源提供的 `SymbolInfo.timezone` 与 `session` 只在设置页展示，底栏也无法筛选普通交易时段。用户因此难以将图表时间与交易所时钟对齐，盘前/盘后分钟也无法按 Regular/Extended 选择。

## What Changes

- 启用可搜索 IANA 时区选择；数据feed 默认跟随 Exchange 时区，离线/静态数据默认 UTC。
- 时间轴与十字光标时间标签按活动时区呈现，底层时间戳、Go To UTC 输入和现有 UTC 周期聚合边界保持不变。
- 启用 Regular/Extended 时段选择；对有效 `SymbolInfo.session` 按交易所时区过滤源分钟后再汇总，Extended 显示数据源提供的全部分钟。
- 对 `24x7`、静态数据或不可解析的 session 禁用时段过滤；时区/时段切换本地重算，不重新请求历史。
- Package: `@shiye515/trading-chart`；不修改发布 manifest、公开属性或类型，但新增已发布 UI 行为并增加 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：修改时间轴、十字光标、底栏、行情session解析和分钟汇总过滤行为。

## Impact

影响 `ticks.ts`、`renderer.ts`、行情hook及聚合层、底栏、时区/时段选择器、图表实例状态、单元测试、README 和 `.changeset/`；不新增依赖。

## Non-Goals

不更改 Go To 的 UTC 输入语义、UTC 聚合桶、session 假期日历、公司行动标记、公开受控属性、服务端状态存储或布局持久化。
