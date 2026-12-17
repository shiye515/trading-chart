# Proposal

## Why

当前图表只绘制价格序列，缺少常用指标与指标图例。用户需要与当前数据和实时更新保持同步的技术指标，既能叠加在价格图上，也能显示于独立副图。

## What Changes

- 导出指标定义与配置类型，增加可选注册、受控和非受控指标实例属性。
- 实现 SMA、EMA、RSI、MACD 和布林带，包含指标副图、刻度、图例值、参数设置和移除。
- 启用指标选择器，并将指标实例接入现有图表、行情源、主题与样式。
- 指标本地计算；增加 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：替换指标选择器空状态，扩展渲染、数据更新、窗格布局、图例和指标控件。

## Impact

`@shiye515/trading-chart` 新增导出类型和可选属性。影响图表渲染、指标计算、窗格几何、工具栏对话框、图例、包导出、测试与 README。不增加运行时依赖。

## Non-Goals

不接入远程指标服务、脚本语言、绘图联动、跨窗格轴联动、指标模板或预设。交易时段与延长时段另行实现。
