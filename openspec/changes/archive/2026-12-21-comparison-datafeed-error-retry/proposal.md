# Proposal

## Why

比较品种解析或历史请求失败时，Compare 图例目前只显示 `Unavailable`，没有错误类别或恢复操作。某个比较项可以因此一直缺失，即使主图和其他比较项正常运行。

## What Changes

- 为单个比较品种显示 connection error 或 history error 提示及 Retry 操作。
- Connection retry 重新解析该品种；history retry 重试失败的历史请求并保留已加载数据。
- Retry 只影响目标比较品种，不重置主图或其他比较项；错误消除后恢复正常图例状态。
- `@shiye515/trading-chart` 用户可见功能更新；不改公共 API、manifest 或依赖，增加 minor changeset。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：反馈并恢复单个比较品种的解析/历史错误。

## Impact

影响 comparison session snapshot、`ComparisonLegend`、图表接线、测试、README 和 changeset。现有比较 stream 断流反馈继续独立工作。

## Non-Goals

- 改变主图 connection/history error 行为或公开 Datafeed 接口。
- 自动重试、provider-specific error text，或覆盖比较 stream disconnected 的处理。
