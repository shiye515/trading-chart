# Design

## Context

`useComparisonDatafeeds` 为每个 comparison symbol 维护独立 session 和 snapshot，snapshot 已包含 `streamStatus`；但 `TradingChart` 当前只基于 loading/解析状态构造图例项。`ComparisonLegend` 因而无法标出 ready 但断开的 stream，也无法调用该 session 的 Retry。

## Goals / Non-Goals

**Goals:**

- 为每个 comparison 品种独立显示 stream 断开状态。
- 断流时保留已加载 comparison bars 和最后涨跌幅。
- 只重试受影响的 comparison stream，不重新加载历史。

**Non-Goals:**

- 比较品种解析/历史错误详情，或改变主图 stream 行为。
- 修改公共 Datafeed API 或添加自动重连。

## Decisions

1. **在 comparison snapshot 投影中附带 session retry action。** 扩展 `useComparisonDatafeeds` 的内部返回值，让 `TradingChart` 能调用对应 symbol 的 `retryStream`。session 仍彼此独立；不导出新的 public hook/API。

2. **给图例项添加可选 stream 元数据。** `TradingChart` 将 `streamStatus` 和该品种的 retry action 传入 `ComparisonLegendItem`。现有 loading/ready/unavailable 仍表示数据可用性；stream disconnected 是独立状态。

3. **只在断流的行显示提示和操作。** 对该行显示 `Live updates disconnected` 与 `Retry live updates for <symbol>`。保留颜色标识、折线及最后涨跌幅；连接恢复后只清除此行的提示。

4. **复用现有 session retry。** 操作只替换对应品种的订阅，沿用 generation guard，不调用 `getBars`。其他 comparison 和主图保持不变。

5. **增加 minor changeset。** 这是用户可见功能，虽不改变 public types，仍使用 minor changeset。

## Risks / Trade-offs

- [Risk] 未实现 status callback 的旧 feed 无法报告后续异步断流。→ 保持其现有行为，仅在 session 明确报告 disconnected 时显示状态。
- [Risk] 断流时旧涨跌幅可能被误认为实时值。→ 在该品种数值旁明确显示断流提示。
- [Trade-off] 断流行会占用更多图例宽度。→ 只在受影响的品种显示 Retry。

## Migration Plan

从 `useComparisonDatafeeds` 暴露每个 session 的 Retry action，在 `ComparisonLegend` 添加 per-row 状态和操作并由 `TradingChart` 接线；补 hook/legend/chart tests，更新 README，增加 minor changeset，最后运行 `pnpm check` 和严格 OpenSpec validation。未运行 scratch consumer project。
