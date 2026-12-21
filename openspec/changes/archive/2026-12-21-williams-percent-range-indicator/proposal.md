# Proposal

## Why

目前副图已有 RSI、Stochastic 和 CCI，但没有以超买/超卖区间表示价格相对近期高低点位置的 Williams %R。该指标能补充一种经典的有界动量研究，并复用现有独立副图能力。

## What Changes

- 新增默认周期 14 的 Williams %R 指标，计算滚动最高价与最低价相对当前收盘的位置。
- 在独立副图固定显示 -100 到 0 的轴，并标出 -80 与 -20 参考线；平坦区间输出 -50。
- 无效 OHLC 打断并重新预热周期窗口；接入指标选择器、设置、布局、README 和 Playground。
- 不改变公开 API 或依赖；为 npm 包增加 minor changeset。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: 注册 Williams %R、定义公式与独立副图参考范围。

## Impact

影响内置计算、指标副图渲染、root 与 package 测试、README 和 Playground。

## Non-Goals

- 平滑 %R 或信号线。
- 自动交易、告警或策略信号。
- 改动其它动量指标行为。
