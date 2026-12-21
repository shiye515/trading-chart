# Design

## Context

`Snapshot` 已分别记录 `connectionError` 与 `historyError`，`start` session 也提供 `retryConnection()` 和 `retryHistory()`；但 `useComparisonDatafeeds` 目前只向图表暴露 snapshots 与 `retryStream`，比较图例无法显示或恢复前两类错误。

## Goals / Non-Goals

**Goals:**

- 按比较品种分别显示 connection/history error。
- connection retry 重新运行 ready/resolve 流程；history retry 只重试失败的历史请求。
- 保留已经加载的 bars/百分比及其他比较 stream。

**Non-Goals:**

- 改变主图错误状态、Datafeed 公共 API 或 stream disconnect Retry。
- 自动重试、展示 provider 异常原文或重试 empty-history 状态。

## Decisions

1. **通过比较 snapshot 投影暴露两个 session actions。** 在现有内部 `ComparisonSnapshot` 上增加 `retryConnection` 与 `retryHistory`，由 `useComparisonDatafeeds` 在 session 创建和 snapshot 更新时附带。与现有 `retryStream` 一样，不导出新 public API。

2. **分别传递错误类别和 Retry action。** `TradingChart` 从 `connectionError` / `historyError` 选择对应的图例字段和 action。连接错误使用 `retryConnection`；历史错误使用 `retryHistory`，不重新解析或重订阅。

3. **图例错误提示独立于 loading/ready/unavailable。** 连接错误显示通用连接提示；历史错误显示通用历史提示。已加载的历史和涨跌幅继续可见，错误重试只改变目标行。existing stream disconnected 提示继续使用其独立 Retry。

4. **失败后保留 retry 能力。** connection/history retry 失败后，由 session snapshot 保留错误状态；成功后清除对应错误并恢复该行正常显示。

5. **增加 minor changeset。** 该功能改变已发布图表的可见行为，但不改变 public API 或 manifest；按 proposal 添加 minor changeset。

## Risks / Trade-offs

- [Risk] connection/history error 与 stream disconnected 可能在同一 row 同时出现。→ 图例将错误消息和对应 Retry 与既有 stream warning 分开展示，每个 action 只处理其对应类别。
- [Risk] retry action 可能在 session 已卸载后触发。→ 复用 session 已有 `active` 检查；已移除品种的图例项随 snapshot 删除。
- [Trade-off] 每行可能有多个状态控件。→ 仅在对应错误存在时显示其 Retry。

## Migration Plan

将 connection/history retry actions 投影到 comparison snapshots，在 `TradingChart`/`ComparisonLegend` 显示对应状态和操作；补 connection/history retry 与 symbol isolation tests，更新 README，添加 minor changeset，然后运行 `pnpm check` 和 strict OpenSpec validation。未运行 scratch consumer project。
