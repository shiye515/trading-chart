# Proposal

## Why

图表样式目前都按时间保留每个价格 bar，缺少基于收盘价突破的 Line Break 视图。三线突破可减少小幅反向波动对趋势阅读的干扰。

## What Changes

- 在图表样式菜单中增加 Line Break，采用固定 3-line reversal 规则。
- 仅在收盘价延续趋势或突破最近三根线的反转阈值时绘制线形蜡烛。
- 对未产生新线的源时间槽不绘图，累计其成交量到下一根生成线；保留源时间槽以兼容现有时间轴和交互。
- npm 包 `@shiye515/trading-chart`：扩展公开 `ChartStyle` 联合类型，增加 minor changeset；不改 manifest。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：增加 Line Break 样式及其突破/反转行为。

## Impact

影响 series style transform、价格绘制、图标/菜单、状态栏、布局保存、README 和测试；不新增依赖。

## Non-Goals

- 可调线数、砖块尺寸或百分比反转阈值。
- Renko、Kagi、Point & Figure 以及其他非时间型样式。
- 压缩时间轴；未生成线的源时间位置保留为空白槽位。
