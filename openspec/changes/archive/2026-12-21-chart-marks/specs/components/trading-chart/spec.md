# components/trading-chart Specification (delta)

## MODIFIED Requirements

### Requirement: 行情源与品种契约

包根 SHALL 公开 `Datafeed`、`DatafeedConfiguration`、`SymbolSearchResult`、`SymbolInfo`、`HistoryRequest`、`HistoryResult` 以及标记相关公开类型；`TradingChartProps.datafeed` 可选。`onReady()` 异步声明 `baseInterval: '1m'`。`searchSymbols(query)` 异步返回含唯一 `symbol`、`description`、`exchange`、`type` 的候选数组，无匹配返回空数组。`resolveSymbol(symbol)` 异步返回上述品种字段及 `timezone`、`session`、`priceScale` 和 `minMove`；`timezone` SHALL 为有效 IANA 标识，`session` SHALL 为 `24x7` 或一个以上以分号分隔的 `HHmm-HHmm[:days]` 时段，`days` 使用 1=周日到 7=周六。未知 timezone 或不可解析 session 不得拒绝品种解析：时区回退 UTC，非法 session 禁用过滤并显示 All hours；未知代码仍拒绝解析。组件 SHALL 在客户端就绪后以 `symbol`（默认 `DEMO`）直接解析，后续读写行情使用该结果。搜索入口保持禁用。

#### Scenario: 初始化与直接解析
- **WHEN** 仅提供行情源，服务端渲染后客户端挂载
- **THEN** 服务端不调用行情源，客户端等待就绪再解析 `DEMO`，不自动搜索，解析成功前不读取历史或订阅

#### Scenario: 解析失败
- **WHEN** 就绪或解析请求失败
- **THEN** 图表显示空序列，不请求历史、不订阅、不回退演示行情

#### Scenario: session 元数据回退
- **WHEN** 品种返回未知 timezone 或无法解析的 session 字符串
- **THEN** 品种仍可显示；时区回退 UTC，Session 过滤禁用且所有源分钟保留

## ADDED Requirements

### Requirement: 可选标记 Datafeed 能力

`DatafeedConfiguration` MAY 声明 `supportsMarks` 和 `supportsTimescaleMarks`。当对应标志为 `true` 时，`Datafeed` SHALL 可提供异步 `getMarks(info, request)` 或 `getTimescaleMarks(info, request)` 方法。`MarkRequest` 的 `from`/`to` 为 UTC 毫秒并表示左闭右开时间范围，且包含当前 `interval`。标志缺省或为 `false` 时组件不得调用相应方法。

#### Scenario: 独立声明支持
- **WHEN** `onReady()` 声明仅支持 `supportsMarks`
- **THEN** 组件可调用 `getMarks`，但不得调用 `getTimescaleMarks`

#### Scenario: 未声明支持保持兼容
- **WHEN** 既有行情源只返回 `{ baseInterval: '1m' }`
- **THEN** 组件不请求标记，行情历史和实时订阅照常运行

### Requirement: 可见标记窗口

当 `onReady()` 声明支持相应标记且 Datafeed 实现对应方法时，组件 SHALL 对当前品种、周期和可见 UTC 时间范围调用 `getMarks` 或 `getTimescaleMarks`，请求采用左闭右开 `[from,to)` 范围。视野、周期、品种或行情源变化后 SHALL 使用最新请求结果；较早的异步结果不得覆盖新结果。未声明支持、静态数据或请求失败 SHALL 显示空标记且保持图表可用。主题、图表样式、价格轴和显示时区变化不得重取标记。

#### Scenario: 支持的标记请求
- **WHEN** 行情源声明 `supportsMarks` 并返回当前可见范围标记
- **THEN** `getMarks` 收到当前 symbol、interval 与 UTC 时间范围，结果只关联该视野

#### Scenario: 不支持或静态数据
- **WHEN** 行情源未声明标记支持，或图表使用静态 `data`
- **THEN** 不调用标记方法，图表正常显示且没有标记

#### Scenario: 过期或失败的标记请求
- **WHEN** 快速切换品种后旧请求最后返回，或当前标记请求失败
- **THEN** 旧结果不覆盖当前标记；失败时只隐藏标记，不清空或改变行情

#### Scenario: 显示属性变化
- **WHEN** 只切换主题、样式、价格轴或显示时区
- **THEN** 现有标记保留且不重新请求 Datafeed

### Requirement: K 线标记

`ChartMark` SHALL 提供唯一 `id`、UTC 毫秒 `time`、单/双字符 `label`、有效颜色和纯文本详情行。组件 SHALL 只在 `time` 精确匹配当前显示 K 线的开盘时间时绘制圆形标记；每根 K 线最多绘制 10 个，超出部分忽略并保持稳定顺序。标记位置 SHALL 关联对应 K 线但不改变 OHLC、成交量、价格范围或指标计算。鼠标悬停、触摸或键盘聚焦 SHALL 显示标记详情。

#### Scenario: 分红与财报标记
- **WHEN** feed 为可见 K 线返回 `D` 与 `E` 标记及详情
- **THEN** 对应 K 线旁显示两个有颜色的圆形标签，触发后显示各自纯文本详情

#### Scenario: 无匹配 K 线或超量
- **WHEN** 标记时间不匹配当前周期 K 线，或同一根 K 线收到超过 10 个标记
- **THEN** 不绘制无法锚定的标记；只绘制前 10 个有效标记，不影响价格定标

### Requirement: 时间轴标记

`TimescaleMark` SHALL 提供唯一 `id`、UTC 毫秒 `time`、标签、颜色、几何形状（`circle`、`square`、`diamond` 或 `triangle`）和纯文本 tooltip。组件 SHALL 在普通时间刻度上方的独立标记带中绘制可见范围内的标记；该标记带仅在存在有效标记时占用布局高度。标记 SHALL 按时间锚定且不移动 K 线或改变时间视野。悬停、触摸或聚焦标记 SHALL 显示 tooltip。

#### Scenario: 时间轴事件标记
- **WHEN** 当前范围含带 `shape` 和 tooltip 的 timescale mark
- **THEN** 时间轴上方出现对应形状，悬停、触摸或聚焦后显示纯文本 tooltip

#### Scenario: 标记带布局
- **WHEN** 标记带从无标记变为有标记，再变回无标记
- **THEN** 布局为标记保留或释放高度，K 线横向位置和时间轴数据位置不变

### Requirement: 标记交互

标记 SHALL 可通过指针与键盘定位，并具有包含标签和时间的可访问名称。激活标记可固定其文本详情；Escape 或点击外部关闭详情。标记命中优先于空白处平移，但不得抢占活动绘图工具的创建/编辑手势；标记交互不得移动十字光标锚点、改变绘图对象或启动平移。

#### Scenario: 键盘查看详情
- **WHEN** 键盘焦点移至事件标记并按 Enter
- **THEN** 打开该标记详情并将焦点置于详情区域；Escape 关闭后焦点回到标记

#### Scenario: 不触发图表平移或绘图
- **WHEN** 选择模式下激活标记，或绘图模式中开始绘图手势
- **THEN** 标记激活不平移图表；绘图工具仍按既有规则创建或编辑对象
