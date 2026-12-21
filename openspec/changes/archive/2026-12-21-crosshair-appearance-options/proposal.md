# Proposal

## Why

十字光标目前始终使用虚线和主题固定颜色，使用者无法将它匹配到自定义配色，也无法选择实线或点线。

## What Changes

- 为 `TradingChartProps` 增加可选的 `crosshairColor` 与 `crosshairLineStyle`（`solid`、`dashed` 或 `dotted`），默认保持当前主题色与虚线。
- 将外观应用于本地图表十字线和同步竖线，不改变标签、坐标、视野或 callbacks。
- 这是 `@shiye515/trading-chart` 的增量公共 API；增加 minor changeset 和 ESM/CommonJS 类型覆盖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：配置十字光标线条颜色与线型。
- `packaging/npm-package`：在 ESM/CommonJS 声明中公开新的十字光标外观属性。

## Impact

涉及 TradingChart 属性、renderer inputs、十字光标测试、README、包类型声明和 changeset。不增加运行时设置控件、依赖或 manifest 字段。

## Non-Goals

- 改变十字光标吸附、标签、线宽或磁吸行为。
- 将十字光标外观写入 layout。
