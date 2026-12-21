# Spec Delta

## MODIFIED Requirements

### Requirement: Regular 与 Extended 时段
行情源具有有效非 `24x7` regular session 时 SHALL 默认使用 Regular 模式并允许切换 Extended。Regular 仅显示 `session` 内分钟；Extended 在存在有效非 `24x7` `extendedSession` 时仅显示其 schedule 内分钟，否则显示 feed 返回的全部分钟。两种 schedule 均按 `SymbolInfo.timezone` 解释，且不合成行情。切换模式 SHALL 本地重新过滤并汇总，不重新请求或订阅；视野尽可能保持原 UTC 范围，指标按过滤后的数据重算。静态数据、`24x7` 或不可解析 regular session 显示 All hours 且不启用过滤。

#### Scenario: Regular 默认与盘前盘后
- **WHEN** 行情源提供有效常规时段并返回常规及盘前分钟
- **THEN** 默认 Regular 只显示并汇总常规 session 分钟

#### Scenario: Extended 显示所有可用分钟
- **WHEN** 在缺少或带无效 `extendedSession` 的有效 session 品种上选择 Extended
- **THEN** regular、盘前和盘后 feed 分钟都可见；不生成 feed 未提供的分钟

#### Scenario: Extended 遵循扩展时段
- **WHEN** `extendedSession` 为 `0400-2000:23456`，feed 返回 03:59、04:00、19:59 与 20:00 的分钟，并选择 Extended
- **THEN** 只显示 04:00 和 19:59 分钟，不生成缺失行情

#### Scenario: 时区独立于交易日历
- **WHEN** 选择 `Asia/Tokyo` 显示，同时品种 Exchange timezone 为 `America/New_York` 且切换 Regular 或 Extended
- **THEN** 时间标签使用东京时区，而对应 regular 或 extended schedule 仍按纽约本地时间过滤

#### Scenario: 时段切换本地重算
- **WHEN** 在已载入历史且已订阅的品种上切换 Regular 与 Extended
- **THEN** 两种 schedule 的分钟从已保留 source data 本地重新汇总，不新增历史请求或实时订阅

#### Scenario: 24x7 与静态数据
- **WHEN** 使用 `session="24x7"` 或静态 `data`
- **THEN** Session 显示 All hours 且不可用，数据不被过滤
