# components/trading-chart Specification (delta)

## MODIFIED Requirements

### Requirement: 时间轴
组件 SHALL 在主窗格下方绘制时间轴，刻度标签格式随可见时间范围自适应，并使用当前图表显示时区的本地日历字段：日内范围显示时分，跨日范围显示日期，跨月范围突出月份。周期桶和 K 线时间戳仍为 UTC，不得因显示时区移动锚点。

#### Scenario: 日内格式
- **WHEN** 可见范围不超过一天
- **THEN** 时间轴标签使用当前显示时区的“时:分”格式

#### Scenario: 跨月格式
- **WHEN** 可见范围跨越多个月份
- **THEN** 时间轴出现当前显示时区的月份名称标签

#### Scenario: 时区日界
- **WHEN** 显示时区变更使一根 K 线落入另一个本地日期
- **THEN** 日期和月份刻度按新的本地日历更新，K 线位置和 UTC 时间戳不变

### Requirement: 十字光标
指针在主窗格内移动时，组件 SHALL 显示十字光标：竖线吸附到最近 K 线中心，横线跟随指针纵向位置，轴标签分别显示指针处价格及该 K 线在当前显示时区中的时间；指针离开后十字光标及标签 SHALL 隐藏。切换显示时区不得改变吸附的 K 线或价格读数。

#### Scenario: 悬停显示
- **WHEN** 指针移入主窗格并移动
- **THEN** 出现十字光标线，且价格轴与时间轴各出现一个跟随的标签

#### Scenario: 离开隐藏
- **WHEN** 指针移出图表区域
- **THEN** 十字光标线与两个轴标签全部隐藏

#### Scenario: 时区变化后的光标时间
- **WHEN** 保持指针所指 K 线不变并将显示时区从 UTC 切至 Exchange
- **THEN** 时间标签改为该交易所时区的当地时间，价格及 K 线索引不变

### Requirement: 后续阶段才可用的控件
对比、指标模板、保存、布局管理、快速搜索、快照、斐波那契、形态、预测测量、标注、图标、测量、放大 SHALL 继续为不可用控件。Timezone 与 Session 入口在有可选择时区/有效 session 时 SHALL 可用；缺少有效 session 时 Session 入口显示 All hours 且不可用。光标选择、趋势线/水平线/射线/矩形绘图、磁吸、保持绘图模式、锁定、隐藏、清除和对象树 SHALL 按既有绘图规则可用。撤销与重做 SHALL 在未实现历史记录时保持不可用。

#### Scenario: 不可用控件
- **WHEN** 点击上述不可用按钮
- **THEN** 图表状态不变，图表样式按钮仍可打开菜单

#### Scenario: 不可用切换控件显示激活态
- **WHEN** 某个切换控件在激活状态下不可用
- **THEN** 该控件同时具有 `aria-disabled="true"` 和 `aria-pressed="true"`，点击后状态不变

#### Scenario: 自动缩放初始激活
- **WHEN** 默认渲染图表
- **THEN** 自动缩放按钮可用且具有 `aria-pressed="true"`

#### Scenario: 尚未实现的控件
- **WHEN** 点击对比、保存或任一尚未接入的工具
- **THEN** 图表状态不变，控件仍带不可用提示

#### Scenario: 指标选择器空状态
- **WHEN** 搜索没有匹配的已注册指标定义
- **THEN** 显示无可用指标的提示，不添加指标且图表保持不变

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

#### Scenario: 清除控件空状态
- **WHEN** 图表没有任何绘图对象
- **THEN** 清除全部绘图按钮不可用；光标、绘图、磁吸、锁定、隐藏及对象树按钮可用

### Requirement: 底栏
绘图区下方 SHALL 有高 38px 的底栏，顶部有 1px 分隔线。左侧依次为范围标签 `5y`、`1y`、`6m`、`3m`、`1m`、`5d`、`1d` 和可用的日期跳转按钮；右侧依次显示当前时区、Session 模式、分隔线、百分比、对数和自动缩放。Timezone SHALL 打开可搜索的时区选择器；Session SHALL 打开 Regular/Extended 单选菜单。当前选择以文字和无障碍状态呈现。

#### Scenario: 底栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 底栏按现有顺序显示 7 个范围标签、跳转、当前时区、Regular/Extended 或 All hours、`%`、`log` 与 `auto`

#### Scenario: 日期跳转入口
- **WHEN** 激活日期跳转按钮
- **THEN** 打开日期与时间输入对话框

#### Scenario: 范围标签提示
- **WHEN** 查看底栏 `1d` 标签
- **THEN** 其悬停提示为 `1 day in 1 minute intervals`

### Requirement: 行情源与品种契约
包根 SHALL 公开 `Datafeed`、`DatafeedConfiguration`、`SymbolSearchResult`、`SymbolInfo`、`HistoryRequest`、`HistoryResult`，`TradingChartProps.datafeed` 可选。`onReady()` 异步声明 `baseInterval: '1m'`。`searchSymbols(query)` 异步返回含唯一 `symbol`、`description`、`exchange`、`type` 的候选数组，无匹配返回空数组。`resolveSymbol(symbol)` 返回上述字段及 `timezone`、`session`、`priceScale`、`minMove`；`timezone` SHALL 为有效 IANA 标识，`session` SHALL 为 `24x7` 或一个以上以分号分隔的 `HHmm-HHmm[:days]` 时段，`days` 使用 1=周日到 7=周六。未知 timezone 或不可解析 session 不得拒绝品种解析：时区回退 UTC，非法 session 禁用过滤并显示 All hours。未知代码仍拒绝解析。组件 SHALL 在客户端就绪后以 `symbol`（默认 `DEMO`）直接解析，后续读写行情使用该结果；搜索入口保持禁用。

#### Scenario: 初始化与直接解析
- **WHEN** 仅提供行情源，服务端渲染后客户端挂载
- **THEN** 服务端不调用行情源，客户端等待就绪再解析 `DEMO`，不自动搜索，解析成功前不读取历史或订阅

#### Scenario: 解析失败
- **WHEN** 就绪或解析请求失败
- **THEN** 图表显示空序列，不请求历史、不订阅、不回退演示行情

#### Scenario: session 元数据回退
- **WHEN** 品种返回未知 timezone 或无法解析的 session 字符串
- **THEN** 品种仍可显示；时区回退 UTC，Session 过滤禁用且所有源分钟保留

### Requirement: 分钟汇总与日历边界
行情源模式 SHALL 将同一份一分钟数据按现有 16 种 Interval 汇总。日内周期从 UTC 午夜按周期长度划分，日从午夜开始，周从周一开始，1、3、6、12 月从当年一月起按自然月分组。Regular/Extended 选择 SHALL 在分钟汇总前应用：Regular 只保留 Exchange timezone 下匹配 session 的分钟，Extended 保留 feed 提供的全部分钟。各桶左闭右开，以桶起点标时，取最早开盘、最高、最低、最后收盘与成交量之和；只汇总已有分钟、不补空桶，分页落在同一桶的记录合并为一根。筛选不得改变 UTC 桶边界；缺少有效 session 时保留全部分钟。

#### Scenario: 跨页和跳空
- **WHEN** `5m` 下两页分别包含 10:01 的 `(10,13,9,12,4)` 与 10:04 的 `(12,15,11,14,6)`，下一条在 10:10
- **THEN** 10:00 桶为 `(10,15,9,14,10)`，其后只有 10:10 桶

#### Scenario: 跨月和跨年
- **WHEN** 汇总 2023 年最后一分钟与 2024 年第一分钟
- **THEN** 周线分别起于 12 月 25 日和 1 月 1 日，季度线分别起于 10 月 1 日和 1 月 1 日，年线分别起于两年元旦

#### Scenario: Regular 分钟过滤后汇总
- **WHEN** Exchange timezone 下有效 session 为 `0930-1600:23456`，并将图表设为 Regular
- **THEN** 仅 09:30 至 15:59 的有效分钟参与 UTC 分桶，盘前盘后分钟不改变桶的 OHLCV

## ADDED Requirements

### Requirement: 显示时区选择
图表 SHALL 提供 UTC、Exchange 和运行环境支持的 IANA 时区选择。行情源模式默认选择 Exchange 的 `SymbolInfo.timezone`；静态或内置数据默认 UTC。选择器可搜索，并列出有效 IANA 时区。Timezone 设置属于图表实例；选择 Exchange 随 symbol 元数据变化，显式 IANA/UTC 选择在 symbol 切换后保留。时区变化只重绘时间刻度和时间标签，不请求行情或改变底层时间戳、周期汇总、价格/指标/绘图锚点及 Go To 的 UTC 解释。

#### Scenario: Exchange 默认时区
- **WHEN** 行情源解析到 `America/New_York` 且用户没有显式时区选择
- **THEN** 时间轴和光标时间按该区显示；图例品种元数据保持不变

#### Scenario: IANA 选择和搜索
- **WHEN** 在时区选择器搜索并选择 `Asia/Tokyo`
- **THEN** 按东京当地时间更新轴标签，设置留在当前图表实例

#### Scenario: UTC 与 Go To
- **WHEN** 显示时区切换至 `Europe/London` 并打开 Go To
- **THEN** 时间轴按伦敦时区显示，Go To 仍以 UTC 输入和定位

#### Scenario: 夏令时歧义
- **WHEN** 选中具有重复本地时刻的 DST 日期
- **THEN** 时间轴标签附带时区缩写或偏移，使两个不同 UTC 时刻可区分

### Requirement: Regular 与 Extended 时段
行情源具有有效非 `24x7` session 时 SHALL 默认使用 Regular 模式，并允许切换 Extended。Regular 排除 session 之外的分钟；Extended 使用 datafeed 实际返回的全部分钟，不合成缺失行情。session 日历始终使用 `SymbolInfo.timezone`，与显示时区独立。时段切换本地重新过滤和汇总，不重新请求或重新订阅；当前周期视野尽可能保持原 UTC 范围，指标据过滤后的聚合数据重算。静态数据、`24x7` 或不可解析 session 显示 All hours，不启用过滤。

#### Scenario: Regular 默认与盘前盘后
- **WHEN** 行情源提供有效常规时段并返回常规及盘前分钟
- **THEN** 默认 Regular 只显示并汇总常规 session 分钟

#### Scenario: Extended 显示所有可用分钟
- **WHEN** 在有效 session 品种上选择 Extended
- **THEN** regular、盘前和盘后 feed 分钟都可见；不生成 feed 未提供的分钟

#### Scenario: 时区独立于交易日历
- **WHEN** 选择 `Asia/Tokyo` 显示，同时品种 Exchange timezone 为 `America/New_York`
- **THEN** 时间标签使用东京时区而 Regular 过滤仍按纽约 session

#### Scenario: 24x7 与静态数据
- **WHEN** 使用 `session="24x7"` 或静态 `data`
- **THEN** Session 显示 All hours 且不可用，数据不被过滤
