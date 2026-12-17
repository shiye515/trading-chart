# Design

## Context

现有 `TradingChart.tsx` 使用 `data` 引用、周期和样式区分手动轴范围，以数组与周期识别新视野。若每次推送都替换 `data` 属性，用户平移后的视野和手动轴就会反复复位。`model.ts` 已定义 UTC 毫秒 `Bar`，`intervals.ts` 已提供 16 个周期和范围标签，沿用两者。

参考 v32 [必需方法](https://www.tradingview.com/charting-library-docs/v32/connecting_data/datafeed-api/required-methods/)和[订阅生命周期](https://www.tradingview.com/charting-library-docs/v32/connecting_data/datafeed-api/datafeed-subscriptions/)的行为，包括按数量补历史、完整快照及独立订阅标识。以下为本库契约，不引入外部库、服务、素材或协议适配。

## Goals / Non-Goals

**目标** 为每次挂载提供独立行情会话，向既有渲染层交付按周期汇总的 `Bar[]`。保留服务端渲染和无属性用法。

**非目标** 暂不做跨图缓存、交易日历、非分钟输入、历史修订协议、搜索界面或新价格格式系统。

## Decisions

### 公开类型与来源

`TradingChartProps` 增加 `datafeed?: Datafeed`。包根导出下列声明。一次性结果用 Promise，持续更新用回调和独立 ID，避免额外事件库及成对的成功、失败回调。

```ts
interface DatafeedConfiguration {
  baseInterval: '1m'
}
interface SymbolSearchResult {
  symbol: string
  description: string
  exchange: string
  type: string
}
interface SymbolInfo extends SymbolSearchResult {
  timezone: string
  session: string
  priceScale: number
  minMove: number
}
interface HistoryRequest {
  from: number
  to: number
  countBack: number
}
interface HistoryResult {
  bars: readonly Bar[]
  noData: boolean
}
interface Datafeed {
  onReady(): Promise<DatafeedConfiguration>
  searchSymbols(query: string): Promise<readonly SymbolSearchResult[]>
  resolveSymbol(symbol: string): Promise<SymbolInfo>
  getBars(info: SymbolInfo, request: HistoryRequest): Promise<HistoryResult>
  subscribeBars(info: SymbolInfo, onBar: (bar: Bar) => void, subscriberId: string): void
  unsubscribeBars(subscriberId: string): void
}
declare function createSyntheticDatafeed(): Datafeed
```

`symbol` 是单一查询键，搜索结果可直接解析。`minMove / priceScale` 为最小价格步长，两项取正整数。步长、时区与时段供接入方读取，暂不改变坐标轴格式与 UTC 分桶。组件不自动发搜索请求。展示名称和交易所先判断显式属性，再取解析值，原有默认文案只在非行情源模式使用。

原有静态生成器保留。`data !== undefined` 时阻断行情源，只有显式传入且生效的实例会启动客户端副作用。调用方保持实例引用稳定，可在组件外创建或用 `useMemo` 缓存。

### 会话与更新次序

用本地 React effect 和递增代号隔离每个生效的实例、代码与周期组合。相同组合再次出现也有新代号。每一步异步完成或失败、每个订阅回调均检查代号，渲染时也仅消费当前组合的数据。清理先标记失效，再用原实例和唯一 ID 退订，兼容 StrictMode 重挂载。无需假设提供方支持取消请求。

`onReady` 成功且基准为一分钟后调用 `resolveSymbol`。成功后先注册订阅，再读首屏，避免请求期间漏掉推送。为首屏未决期间缓存按时序接受的快照，首屏到达后按时间合并，同时间实时优先。首屏失败也释放缓存供显示。同步订阅失败仍允许读取历史。历史页只向左合并，禁止迟到历史覆盖正在更新的尾部。来源或品种变化立即清除旧数据与待用范围，周期变化先记录时间窗口。失效请求不得触发后续页。

### 以分钟分页，按目标周期保存

按当前分钟的下一边界确定排他上界。默认目标为末尾 650 个非空桶或历史耗尽，范围标签和周期切换还要覆盖其目标起点。请求按分钟分批，每页最多 10,080 分钟，较短窗口按实际所需取数。`countBack` 等于本页目标分钟数，可跨越缺口前补。下一页上界取已接收历史的最早时间，串行加载，直到达到目标且最早目标桶已覆盖到桶首，或 `noData`、空页、无进展、错误。前取期间允许浏览已加载内容，分页之间让出主线程。失败不自动重试。历史覆盖不足按既有回退规则处理。范围请求带独立序号，用户已平移或选择其他范围时不再套用旧窗口。

采用 UTC 日期运算与整数分钟，无需日期库。自然月按年份和月序号向下取整，周回到周一，不用平均月长定位。每页按时间顺序聚合后将相邻同桶摘要合并，旧段提供开盘，新段提供收盘，比较极值并累加成交量。已封闭的桶仅存摘要，尾桶另存末分钟之前的摘要和末分钟完整值，替换末分钟时重算两者，允许最高价回落或成交量缩小。这样无需在年线视图长期保存逐分钟数组。输入只读，缓存保留自有副本。

### 对接图表

以数据集标识区分新来源和同源更新。保留 `data` 原有引用语义。汇总后才执行现有样式转换，前插后从首根重新计算平均 K 线。手动轴使用数据集、周期和样式作为归属，模式失效仍按既有规则恢复。前插保持时间锚点，追加前若末根在最新端则保留右侧空白，否则按新增桶数补偿偏移。复用画布帧调度和现有图例，辅助名称报告汇总后的数量。

### 合成与验证

合成实例以 `DEMO` 为目录，忽略大小写匹配代码或名称，空查询列出全部。用绝对分钟和固定种子生成近期有限历史，结束分钟保持稳定。当前分钟由同一时间函数生成历史和推送快照，跨分钟先结算上一分钟。每个实例按 ID 路由，共享一个有订阅才运行的计时器。相比复用独立的各周期演示数组，这使跨周期数据可核对。

复用 Vitest 假时钟、可延迟 Promise 和现有 Canvas 替身，便于复现竞态，避免依赖真实行情环境。规划阶段已用独立 Node 内存断言核对 2024 年 2 月为 41,760 分钟及该年元旦为周一。尚未实现或运行组件、浏览器及吞吐测试。

## Risks / Trade-offs

- 长周期需要大量分钟数据 → 分页渐进显示，限制在途请求和原始记录驻留量。完整传输成本仍与历史长度相关。
- 行情源忽略退订或返回旧结果 → 先使旧代号失效，再释放资源，以双图共享和快速往返用例验证。
- 稀疏历史的 `from` 可能不足 → 允许按数量补更早分钟，不制造空 K 线。

## Migration Plan

原用法无需迁移。新增接入显式传入稳定实例并省略 `data`，移除 `datafeed` 即恢复原路径。公开导出通过现有双入口发布，随附 minor changeset。
