# Spec Delta

## REMOVED Requirements

### Requirement: 一分钟历史窗口
**Reason:** Split request bounds, paging, invalid-page handling and valid empty-history behavior into separate testable contracts.

**Migration:** UTC minute windows, countBack, ordering and paging behavior remain unchanged. Empty pages are valid only when `noData=true`; rejected or invalid pages retain the existing error/retry behavior.

## ADDED Requirements

### Requirement: Minute history request window
`getBars(info, request)` SHALL return ascending unique finite OHLCV minute bars in `[from,to)` and earlier bars as needed to satisfy positive `countBack`. Timestamps SHALL use UTC milliseconds. `noData` SHALL mark the end of available history.

#### Scenario: 窗口和数量
- **WHEN** 请求 `[10:00,10:03)`、`countBack=4`，每分钟均有记录
- **THEN** 返回 09:59 至 10:02 四根，排除 10:03，若改为 `countBack=2` 则返回 10:00 至 10:02 三根

### Requirement: Minute history paging
The chart SHALL page backward to fill its default view or requested range, stop at history start, deduplicate pages and preserve the existing time anchor when prepending.

#### Scenario: 分页终点
- **WHEN** 连续触及左边界，前页尚未返回，随后返回带 `noData=true` 的非空末页
- **THEN** 仅发起一次以原最早分钟为排他上界的请求，合入末页后停止前取，不覆盖实时尾部

### Requirement: Invalid minute history page behavior
Rejected pages, out-of-order/duplicate/out-of-window bars, invalid minutes and empty pages with `noData=false` SHALL be rejected without merging or automatic retry. Existing bars SHALL remain, and valid live pushes SHALL continue to be accepted.

#### Scenario: 异常和空历史
- **WHEN** 历史拒绝、返回乱序、重复、越过排他上界、无效分钟或空页且 `noData=false`
- **THEN** 不合入该页、不循环重试，保留已显示的合法数据并可继续接收有效推送

### Requirement: Accept empty terminal Datafeed history
An empty page SHALL be valid only when `noData=true`; it SHALL stop history paging without creating a retryable history error.

#### Scenario: 有效空历史
- **WHEN** 初始请求返回 `{ bars: [], noData: true }`
- **THEN** 请求视为成功且历史分页停止，不显示加载错误或 synthetic data

#### Scenario: 已有历史后到达空末页
- **WHEN** 已加载合法 bars 后，较早的请求返回 `{ bars: [], noData: true }`
- **THEN** 保留已加载 bars 并停止前取，不显示错误或空历史状态

### Requirement: Accessible empty Datafeed history state
When an initial Datafeed history request returns an empty terminal page, the chart SHALL show an accessible non-retryable empty-history status. A valid live bar SHALL clear that status and become visible.

#### Scenario: Show an empty-history status
- **WHEN** a Datafeed resolves its initial history request with no bars and `noData=true`
- **THEN** the chart shows `No chart history is available` as a status and provides no Retry action

#### Scenario: Live data arrives after empty history
- **WHEN** a valid live bar arrives after an empty-history response
- **THEN** the chart displays the bar and clears the empty-history status
