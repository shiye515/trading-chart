# Spec Delta

## ADDED Requirements

### Requirement: 比较 stream 断流反馈与重试
当某个 comparison Datafeed stream 断开时，比较图例 SHALL 按品种显示可访问的断流提示和 Retry 操作，同时保留已加载折线与最后涨跌幅。重试 SHALL 只替换该品种的 stream，使用新的 subscriber id，不重新请求历史，也不影响其他 comparison。被替换 stream 迟到的 status 和 bar events SHALL 被忽略。

#### Scenario: 比较流断开时保留最后值
- **WHEN** 一个 comparison stream 报告 `disconnected`
- **THEN** 仅该品种图例显示断流提示和 Retry 操作，其折线及最后涨跌幅仍可见

#### Scenario: 单独重试一个比较流
- **WHEN** 用户重试该 comparison，新的 stream 报告 `connected`
- **THEN** 仅该品种提示清除，历史保持不变，其他 comparison 不受影响

#### Scenario: 重试失败或旧回调迟到
- **WHEN** 新 stream 再次断开，或旧 stream 迟到地报告 bar/status
- **THEN** 当前品种仍显示断开状态，旧事件不得改变任何当前 comparison 数据
