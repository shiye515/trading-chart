# Spec Delta

## ADDED Requirements

### Requirement: 比较品种连接错误反馈与重试
当比较品种准备连接或解析失败时，比较图例 SHALL 显示可访问的连接错误提示和 Retry 操作。Retry SHALL 只重新准备并解析该品种；成功后清除该错误并继续加载历史，失败后保留提示和 Retry。主图和其他比较品种 SHALL 不受影响。

#### Scenario: 重试比较品种解析
- **WHEN** 某个比较品种解析失败后，用户选择 Retry 且解析成功
- **THEN** 仅该品种连接错误提示清除并开始加载历史，主图和其他比较项保持不变

#### Scenario: 比较品种连接重试仍失败
- **WHEN** Retry 后该比较品种仍无法准备或解析
- **THEN** 该行继续显示连接错误提示和 Retry 操作，其他比较项保持不变

### Requirement: 比较品种历史错误反馈与重试
当比较品种的历史请求失败或返回无效 page 时，比较图例 SHALL 显示可访问的 history error 提示和 Retry 操作，并保留已加载 bars 与当前比较值。Retry SHALL 只重试该品种失败的历史请求，不重新解析、不重新订阅且不影响其他品种。成功后 SHALL 清除该提示；再次失败时 SHALL 保留提示和 Retry。

#### Scenario: 重试比较品种历史请求
- **WHEN** 某个比较品种历史请求失败后，用户选择 Retry 且请求成功
- **THEN** 该品种新增有效历史、错误提示清除，已有数据和其他比较项保持不变

#### Scenario: 比较品种历史重试仍失败
- **WHEN** Retry 后该品种历史请求再次失败或返回无效 page
- **THEN** 该行继续显示 history error 和 Retry，已加载数据与其他比较项保持不变
