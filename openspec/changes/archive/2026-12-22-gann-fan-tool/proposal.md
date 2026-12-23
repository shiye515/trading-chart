# Proposal

## Why

当前 drawing toolbar 已有 Fibonacci Fan 和 Fibonacci Channel，但缺少 Gann Fan。Gann Fan 的九条价格/时间比例射线是常用趋势分析工具，补齐后可扩展现有双锚点 fan 绘图能力。

## What Changes

- 在左侧绘图工具栏与 Quick Search 中新增 `Gann Fan`。
- 使用两个递增时间锚点：起点定义 fan origin，第二点校准 1x1 射线；按 1x8、1x4、1x3、1x2、1x1、2x1、3x1、4x1、8x1 比例投影九条射线。
- 以源 K 线间隔作为时间单位，按活动价格轴模式计算价格单位；log 模式使用 log-price 空间。
- 支持预览、编辑、命中测试、history、layout persistence、锁定/隐藏和品种/数据源清理，并更新 README。
- 用户可见的 package 功能增加 minor changeset；不新增公开 prop/type、manifest 字段或依赖。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Gann Fan 工具与绘图生命周期行为。

## Impact

涉及 drawing type、左侧 toolbar、Gann Fan 几何、renderer、hit-testing、Quick Search、Object Tree、layout/history、测试、README 和 changeset。

## Non-Goals

- 可自定义 angle/level 设置 UI 或公开 DrawingTool 类型 API。
- Gann Box、Gann Square、Fibonacci Speed Resistance Fan 等其它工具。
