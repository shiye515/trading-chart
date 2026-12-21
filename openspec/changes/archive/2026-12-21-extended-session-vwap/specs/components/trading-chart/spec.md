# Spec Delta

## MODIFIED Requirements

### Requirement: 行情源与品种契约
包根 SHALL 公开 `Datafeed`、`DatafeedConfiguration`、`SymbolSearchResult`、`SymbolInfo`、`HistoryRequest`、`HistoryResult`，`TradingChartProps.datafeed` 可选。`onReady()` 异步声明 `baseInterval: '1m'`。`searchSymbols(query)` 异步返回含唯一 `symbol`、`description`、`exchange`、`type` 的候选数组，无匹配返回空数组。`resolveSymbol(symbol)` 异步返回上述字段及 `timezone`、`session`、可选的 `extendedSession`、`priceScale` 和 `minMove`；`timezone` SHALL 为有效 IANA 标识，`session` 与 `extendedSession` SHALL 为 `24x7` 或一个以上以分号分隔的 `HHmm-HHmm[:days]` 时段，`days` 使用 1=周日到 7=周六。未知 timezone 或不可解析 session 元数据不得拒绝品种解析：时区回退 UTC，非法 regular session 禁用过滤，非法/缺失 extended session 使 Extended-mode VWAP 回退本地日界；未知代码仍拒绝解析。组件 SHALL 在客户端就绪后以 `symbol`（默认 `DEMO`）直接解析，后续读写行情使用该结果。搜索入口保持禁用。

#### Scenario: 初始化与直接解析
- **WHEN** 仅提供行情源，服务端渲染后客户端挂载
- **THEN** 服务端不调用行情源，客户端等待就绪再解析 `DEMO`，不自动搜索，解析成功前不读取历史或订阅

#### Scenario: 解析失败
- **WHEN** 就绪或解析请求失败
- **THEN** 图表显示空序列，不请求历史、不订阅、不回退演示行情

#### Scenario: session 元数据回退
- **WHEN** 品种返回未知 timezone 或无法解析的 regular/extended session 字符串
- **THEN** 品种仍可显示；时区回退 UTC，非法 regular session 过滤禁用，非法 extended session 使 VWAP 使用本地日界 fallback

#### Scenario: extendedSession 被选择
- **WHEN** 品种提供有效 `extendedSession` 且用户切换到 Extended mode
- **THEN** 扩展时段数据保留，VWAP 使用扩展开盘时刻重置；切回 Regular mode 后 VWAP 使用 regular `session`

### Requirement: Session VWAP calculation
VWAP SHALL 将典型价格 `(high + low + close) / 3` 按成交量累计加权。Regular mode 使用 `session`，Extended mode 使用可选 `extendedSession`。若对应 schedule 有效且提供 interval duration，VWAP SHALL 在首个包含该 session 开盘时刻的 chart bar 重置；若对应 schedule 缺失、无效或为 `24x7`，则 SHALL 按交易所本地日期重置。指标 SHALL 使用上下文时区；未提供或无效时使用 UTC。

#### Scenario: VWAP 公式和日界重置
- **WHEN** 同一交易所本地日期中出现有效正成交量 bar，随后进入新本地日期，且当前模式没有有效分段 session
- **THEN** VWAP 输出累计 `sum(typical price × volume) / sum(volume)`，并在新日期重新累计

#### Scenario: VWAP regular session 开盘重置
- **WHEN** session 为 `0930-1600:23456` 且一个 1h chart bar 从当地 09:00 开始并覆盖 09:30 开盘
- **THEN** VWAP 在该 09:00 bar 重置一次，后续 10:00 bar 继续累计

#### Scenario: VWAP extended session 开盘重置
- **WHEN** Extended mode 的 `extendedSession` 为 `0400-2000:23456` 且一个 1h chart bar 包含当地 04:00 开盘
- **THEN** VWAP 在该 bar 重置一次并按扩展时段的有效成交量累计

#### Scenario: VWAP 交易时区和夏令时
- **WHEN** regular 或 extended session 开盘时刻在交易所时区遇到夏令时切换
- **THEN** VWAP 按当地 session 开盘重置，UTC 开盘时刻随偏移变化

#### Scenario: VWAP 无效 bar 和零成交量
- **WHEN** OHLC 或成交量无效，或成交量为零
- **THEN** 无效 bar 输出 null 且不改变累计值；零成交量 bar 在已有 VWAP 时输出当前值，否则输出 null

#### Scenario: VWAP 溢出后恢复
- **WHEN** 加权价格、累计值或 VWAP 变为非有限数
- **THEN** 当前 session 剩余 bar 输出 null；下一个 session 重置后有效 bar 可重新产生 VWAP，fallback 模式则在下一本地日期恢复
