# Design

## Context

参见 proposal 和 VWAP delta。当前 VWAP 使用本地日期键重置；datafeed 已提供 `SymbolInfo.session` 与时区，指标上下文已携带 exchange timezone。

## Goals / Non-Goals

**Goals:**

- 在 calculation context 中提供 session 描述、session mode 和当前 interval 的毫秒长度。
- 对 regular 模式的分段 session，以 session 开盘所在的第一个聚合 bar 为重置点。
- 支持不与 interval 边界对齐的 session open、DST、overnight 和跨周边界搜索。
- 缺少有效分段 session、24x7 或 extended 模式下保留本地日期重置。

**Non-Goals:**

- 节假日、半日市或交易所临时闭市日历。
- 为 extended hours 定义专用开闭时间；当前 Datafeed 不提供 extended schedule。
- 将日内 VWAP 拆分成多个午间 session 段。

## Decisions

1. **附加可选上下文，不增加组件属性。** `session`、`sessionMode` 与 `intervalDurationMs` 作为 `IndicatorCalculationContext` 可选字段，继续兼容只接收 `(bars, inputs)` 的自定义指标。

2. **用 session 开盘事件为聚合桶分组。** 对每个 bar，在交易所时区中找到最近的 weekly session opening；若开盘时刻落在 `[bar.time, bar.time + intervalDurationMs)` 内，则该 bar 使用该 opening 作为 session key。这样 1h bar 在 09:00 开始、而市场 09:30 开盘时，会在 09:00 这根 bar 启动 VWAP。对于 split schedule，只采用当日最早的有效 opening，午间复市不重置。

3. **时区转换使用本地 wall time 校正。** 由 `Intl.DateTimeFormat` 逐步校正本地 session 日期/时间到 UTC，DST 切换后仍以实际本地开盘时间决定重置。开盘在不存在的本地分钟时忽略该候选。

4. **对没有 regular-session 边界的情况保留日界 fallback。** 24x7、无效/缺失 session 或 extended 模式使用 exchange-local calendar date；这是因为公开 Feed contract 没有扩展时段 schedule。

## Risks / Trade-offs

- [风险] Extended 模式的盘前 bar 到 regular open 前沿用本地日界 VWAP，无法表示实际 extended 开盘。→ 在上下文缺少 extended schedule 时明确采用日界 fallback。
- [风险] 聚合 bar 混合开盘前后分钟。→ 对首根包含 open 的 bucket 统一以该 bucket 作为重置点，和其他累计研究使用同一 OHLCV bar。
- [风险] session metadata 错误。→ 解析失败时退回本地日界，不使指标失效。

## Migration Plan

扩展 calculation context 并由 TradingChart 传入 session、mode 和 interval duration；添加 session-open 定位与 VWAP session key 测试，更新 README 和 minor changeset，运行 Playground 与完整质量门。上下文属性均为可选，配置与布局无迁移。
