# Design

## Context

现有价格驱动样式都把派生结果投影到 source-time slots；Point & Figure 的列数和 box 数与源 bars 数不同。实现需要单独保存列/box 元数据，同时复用现有 renderer、轴、crosshair 和指标数据流。

## Goals / Non-Goals

**Goals:**

- 从 source closes 生成固定 box grid 的 X/O 列。
- 使用一个等宽 slot 表示一列，并关联该列最近一次成箱的源 UTC 时间。
- 让 volume overlay 按列汇总、价格轴按 box levels 定标，指标继续使用原始 OHLCV。

**Non-Goals:**

- ATR、绝对价差 box size 或 OHLC intrabar path 推断。
- 修改源 bars 或将 box/reversal props 写入 layout。

## Decisions

1. **首个有效 close 固定网格。** Box size 为首个有效 close 绝对值乘 `pointAndFigureBoxSizePercent / 100`，box grid 以该 close 为 level 0。相较于按每个 bar 重算 box size，固定网格可以让历史 column 在新增数据后保持一致；不用 ATR 或绝对价差是为了保持本 change 的一个阈值模式。

2. **用闭合收盘确认 box。** X column 只在 close 跨过完整上行 box 时添加 X，O column 只在 close 跨过完整下行 box 时添加 O。反向闭合收盘达到 reversal-box count 才开启相反列，并从前列 extreme 之外一格开始。使用 close-only，而非 high/low，是因为 OHLC bar 不包含盘中先后路径。

3. **按列范围保存 box level。** 每列保存 direction、起止 level、source time 和 accumulated volume，不为每个 box 单独分配长期对象；单个 source close 跨越多格时更新一段 level range。Renderer 只展开当前可见价格区间内的 levels，并按像素坐标合并重叠 marks，避免超大 box 数导致的内存/绘制开销。

4. **一列一个横向 slot。** 派生显示 bars 每列一个 slot，x 位置按列序号等距布局；列 time 为最后一次增加 box 的 source bar UTC time。由此 crosshair 选列后可映射到对应 source bar，而不是把一个 source bar 展开成多个时间槽。

5. **Volume 只计入一个活动列。** Source volume 累加到当前 column；首列产生前的 volume 归入首列，reversal bar 的 volume 归入新列。未产生新 box 的 source bars 不新建列但其 volume 仍累计到活动列。指标计算保持在原始 source OHLCV。

6. **复用 ChartStyle/package 通路。** `pointAndFigure` 加入现有 style union/menu，两个可选参数由 props 控制。布局存储 ChartStyle；P&F 参数留作宿主配置。没有引入依赖。

## Risks / Trade-offs

- [Risk] Close-only box 判定会忽略同一 bar 内的 high/low 路径。→ 结果稳定且可复现，并在 README 说明。
- [Risk] 大幅价格跳变可能对应大量 boxes。→ 存储为整数 level range，renderer 只绘制可见 levels 并合并像素重合 marks。
- [Trade-off] P&F 列的时间间距不代表原始 bar duration。→ 列等距显示，同时使用 source timestamp 标记每列的行情时间。

## Migration Plan

实现 column/box derivation，接入 `pointAndFigure` renderer/style menu 和价格范围，补算法/renderer/chart/package type tests，更新 README 并增加 minor changeset；随后运行 `pnpm check` 和 strict OpenSpec validation。未运行 scratch consumer project。
