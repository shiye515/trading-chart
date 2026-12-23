# Proposal

## Why

当前 Magnet 只有开/关：最多在 8px 内吸附 OHLC，无法要求锚点无论光标离 OHLC 多远都吸附。明确的 Weak/Strong 模式能覆盖容差吸附和强制精确吸附场景。

## What Changes

- 将 Magnet 拆分为 Off、Weak Magnet、Strong Magnet 三种可访问模式，并在左侧工具栏中显示当前模式和可选菜单。
- Weak 保留现有 8 CSS px OHLC 吸附容差；Strong 对最近可见 K 线始终选择像素距离最近的 Open/High/Low/Close；Off 保留指针原始价格。
- 创建锚点和拖动编辑锚点都使用当前模式；绘图主体移动仍按既有整体位移行为。
- 更新 README 并新增 minor changeset。包名保持 `@shiye515/trading-chart`，不修改 public API 或 package manifest。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：扩展现有 Magnet 行为，支持 Off/Weak/Strong 吸附模式。

## Impact

影响 `DrawingState`、左侧工具栏、OHLC 坐标转换、TradingChart 创建/编辑交互和测试、README 与 changeset。布局 schema 和绘图对象格式不变。

## Non-Goals

- 改变 8 CSS px 的 Weak 容差。
- 对绘图主体整体拖动启用吸附，或改变指标、十字光标与 Bar Replay 的定位。
- 更改 OHLC 最近距离相同时的既有选择顺序。
