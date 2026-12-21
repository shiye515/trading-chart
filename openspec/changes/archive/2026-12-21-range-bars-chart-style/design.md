# Design

## Context

`seriesStyles.ts` 已包含 Renko 与 Point & Figure 转换。Range 也按价格跨度生成 bars，但跨度来源和反向规则不同，因此需独立转换逻辑以免改变 Renko 行为。

## Goals / Non-Goals

**Goals:**

- 按固定百分比 span 和 source close 生成 Range OHLC bars。
- 一个 source close 跨过多个 span 时，保留有序时间映射并生成多根 bars。
- source volume 只分配一次，指标继续收到原始 OHLCV。

**Non-Goals:**

- ATR/绝对价差 span 或推断 high/low 盘中顺序。
- 改动 Renko 语义、源 bars 或保存 layout 配置。

## Decisions

1. **首个有效 close 固定 span。** 计算 `abs(firstValidClose) * rangeBarSizePercent / 100` 并在序列内保持固定。百分比 span 可适配不同价格量级且不会因后续 bars 改变历史 box；ATR 与绝对 span 留待独立扩展。

2. **从最近生成 close 推进。** 对每个有效 source close，计算与最近生成 close 的有符号距离，生成 `floor(abs(distance) / span)` 根 bars。每根 bar 只推进一个 span；反向移动达到一个完整 span 就生成反向 bar，不额外要求 reversal count。仅使用 close，避免猜测 source high/low 的先后顺序。

3. **每根 bar 的 OHLC 是一个 span 两端。** `open` 为上一个生成 close，`close` 为沿移动方向前进一个 span 后的阈值；`high/low` 为两个端点。`range` style 复用现有 OHLC renderer，不增加独立 glyph 系统。

4. **在 source 区间内分配时间。** 同一 source close 生成多根 bars 时，时间在前一个 source time 之后递增并延伸到当前 source time，最后一根使用精确 source time。没有跨完整 span 的 source intervals 不生成显示 bar。

5. **volume 累积并守恒。** 未生成 bar 的 source volume 累积；当前 source close 生成一根或多根 bars 时，将累计 volume 均分，浮点余数放在最后一根。指标与 source callbacks 继续使用原始 source bars。

6. **独立于 Renko 转换。** Renko 使用因果 ATR span 和两盒反转；单独实现 Range 避免改变已建立的 Renko 行为。`rangeBarSizePercent` 经现有 ChartStyle/package type 流程公开；不增加依赖。

## Risks / Trade-offs

- [Risk] 首个 close 很小或后续价格跳变很大时会生成许多 Range bars。→ 检查 span/count 的有限性，避免输出不安全价格几何。
- [Risk] 单个 source interval 的生成 bar 数可能超过可用时间精度。→ 复用现有派生序列时间分配方式，并测试输出严格递增。
- [Trade-off] 百分比 span 可能不对齐 instrument tick size。→ 保持静态数据下确定性；tick-aware sizing 可作为后续扩展。

## Migration Plan

在 `seriesStyles.ts` 实现 Range normalization/transform 和单元测试，接入 `range` 样式菜单、OHLC renderer 和 chart state；补 chart/crosshair/source-volume/package type tests，更新 README 并增加 minor changeset。最后运行 `pnpm check` 和 strict OpenSpec validation。未运行 scratch consumer project。
