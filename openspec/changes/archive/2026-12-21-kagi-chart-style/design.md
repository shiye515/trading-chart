# Design

## Context

现有价格驱动样式 `lineBreak` 和 `renko` 都从源 bars 派生独立显示序列；样式菜单和 `ChartStyle` 由 `CHART_STYLES` 统一控制。Kagi 需要保留源时间槽供 crosshair/指标对齐，但其可见路径是反转线而非普通 OHLC candles。

## Goals / Non-Goals

**Goals:**

- 将 Kagi 加入受控/非受控 ChartStyle 菜单，并提供可配置百分比反转阈值。
- 使用源收盘价计算 swing extremes、反转腿及 Yang/Yin 线宽。
- 保持原始 OHLCV、Datafeed、指标输入和源时间戳不变。

**Non-Goals:**

- Point & Figure、传统绝对价格阈值或 ATR 阈值模式。
- 将 `kagiReversalPercent` 写入布局；宿主仍通过 props 提供该显示选项。

## Decisions

1. **用源收盘价驱动 Kagi。** OHLC 的 high/low 在一个时间槽内没有明确先后次序；按 close 更新极值并判断反转可避免猜测盘中路径。与用 high/low 触发相比，这会忽略同一 bar 内未由 close 确认的反转。

2. **使用百分比反转阈值。** `kagiReversalPercent` 默认 1.0，有限值 0.1–50 有效，其余回退 1.0。反转距离为 `abs(current swing extreme close) × percent / 100`；上涨腿从最高 close 回撤达到该距离时反转，下跌腿从最低 close 反弹达到该距离时对称反转。采用百分比 prop 而非固定价格/ATR，方便不同价格品种共用同一设置且无需增加模式菜单。

3. **单独派生 Kagi 路径。** 计算每个源时间槽的 Kagi path point 和 direction/weight 状态；Canvas renderer 绘制竖直价格腿与转向时的水平连接，不把 Kagi 伪装成蜡烛。使用源 bar index 映射 x 位置，使 crosshair、时间轴和绘图锚点仍按源时间对齐。

4. **由摆动突破切换 Yang/Yin 宽度。** 初始 Kagi 线为细线；上涨腿越过前一摆动高点后变粗，下降腿跌破前一摆动低点后变细。只改变 Kagi stroke width，方向颜色沿用主题上涨/下跌色。

5. **让价格轴定标 Kagi 可见路径。** `kagiReversalPercent` 只在 Kagi 样式下重算 path 和可见价格范围；切换该 prop 不请求历史、不重订阅、不改变原始 bars。其他样式按现有逻辑不受影响。

6. **沿用现有类型和布局通路。** 将 `kagi` 加入 `ChartStyle` union；布局继续保存 ChartStyle，阈值保留为宿主 prop。增加 package ESM/CommonJS 类型 fixture 和 minor changeset；不增加依赖。

## Risks / Trade-offs

- [Risk] close-only inputs 会晚于盘中 high/low 确认反转。→ 在 README 说明阈值按源 bar close 检查，不推测 OHLC 内部路径。
- [Risk] Kagi turning points 变稀疏，时间窗内可见 path 可能少于源 bar 数。→ 保留所有源时间槽供交互与指标使用，只由 Kagi path 决定价格线绘制。
- [Trade-off] 阈值只支持百分比模式。→ 保持 API 与默认行为简单；绝对价格/ATR 模式留作独立 change。

## Migration Plan

加入 Kagi threshold normalization 与纯派生算法，添加 Kagi renderer 分支、价格范围、ChartStyle 菜单和布局兼容；补算法/renderer/ChartStyle 集成测试、package 类型和 README，添加 minor changeset。随后运行 `pnpm check` 与 strict OpenSpec validation。未运行 scratch consumer project。
