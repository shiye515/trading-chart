# Proposal

## Why

主图现在能报告实时订阅断开，但比较序列图例仍只根据加载和解析状态展示内容。比较行情停止更新后，旧涨跌幅可能继续显示，却没有断流说明或重试入口。

## What Changes

- 在比较图例中按品种显示实时断流状态和 `Retry live updates` 操作。
- 只重试该比较品种的订阅并使用新的 subscriber id；保留该品种已加载的 bars、涨跌幅和其他 streams，不重新请求历史。
- 忽略被替换比较订阅迟到的状态与 bar events。
- 为可见的比较反馈添加 minor changeset；不改公共 API、manifest 或依赖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：在比较图例中显示并恢复单个比较品种的实时 stream 状态。

## Impact

影响 comparison snapshot/session、`ComparisonLegend`、图表接线、测试、README 和 changeset。主图实时 stream 行为保持不变。

## Non-Goals

- 不处理比较品种解析/历史失败，也不新增解析错误详情。
- 不做自动重连/backoff；未通过 status callback 报告异步断流的 feed 不额外检测。
