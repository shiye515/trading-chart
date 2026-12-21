# Design

## Context

参见 proposal 和 Line Break delta。图表引擎将 `displayBars` 作为主绘制序列，并用时间索引维持 viewport、crosshair 和绘图锚点；技术指标按原始源 OHLCV 计算。

## Goals / Non-Goals

**Goals:**

- 增加固定三线反转 Line Break 转换，保持输出与源 bars 等长、时间一致。
- 生成线只使用 close 方向和最近三根已生成线的极值；不触发时提供不可见的平价槽。
- 将未触发的成交量汇总到下一根线；渲染时隐藏空槽并且只给生成线画无影线实体。
- 指标继续使用原始 bars，Line Break 显示序列保持同长度供时间索引对齐。

**Non-Goals:**

- 可配置线数、tick reversal 或区间百分比。
- 压缩时间轴、修改 feed bars 或历史加载流程。

## Decisions

1. **在系列样式层生成 Line Break bars。** 使用当前源序列从左到右计算，因此平移和缩放不会改变前几根的方向状态。每个源 bar 对应一个展示槽，未触发线时用 last close 的零 range、零 volume 占位，保持索引和时间对齐；渲染器识别后不绘画。

2. **使用收盘价的固定三线规则。** 首根源 bar 初始化 line 序列。当前方向上涨时，收盘价高于最近线收盘就画延续线；严格低于最近三根 line close 的最低值才画向下反转。下跌时对称。相等阈值不触发反转。

3. **把成交量累计到生成线。** 追踪上次输出线后的有效源 volume，在生成新线时写入该线并清零。这样零 range 占位不会吞掉 volume，也不改变 raw feed。

4. **指标仍算原始数据。** 复用现有指标时间索引与规范要求；Line Break 只改变 main price display bars。占位槽保持一一时间对齐，比较序列和指标结果仍与源时间一致。

## Risks / Trade-offs

- [风险] 时间槽保留会在无生成线时形成空白间距，与压缩型 Line Break 的横向节奏不同。→ 选择可 crosshair、可画图且与源时间一致的实现；明确不压缩时间轴。
- [风险] 首根线的方向取决于其源 open/close。→ 明确定义首根以源 open/close 初始化，并测试 flat seed 后的首次方向。
- [风险] source volume 累计可能遇到非有限值。→ 拒绝无效/负 volume，不输出非有限线或坐标。

## Migration Plan

更新 `ChartStyle` 与样式菜单、Line Break transform/renderer、README 和 minor changeset；布局中已保存的旧样式保持有效。运行转换、renderer、根组件和 package tests，再做 Playground 与全量门禁。
