# Design

## Context

现有 Parallel Channel 用第三个屏幕点设定固定像素偏移；Fibonacci Fan 和 Extension 已按价格轴模式投影比例。Fibonacci Channel 需要三锚点并随数据视图变化保持比例，因此几何应存为原始时间/价格锚点并按当前轴重算。

## Goals / Non-Goals

**Goals:**

- 以两个基线锚点和一个偏移锚点生成标准 Fibonacci 平行 levels。
- 在线性、百分比、指数化与对数价格模式下保持相应的平行关系。
- 让工具进入现有绘图对象的预览、命中、编辑、history、layout 和清理流程。

**Non-Goals:**

- 自定义 ratio/颜色设置面板或公开 DrawingTool 类型 API。
- 修改 Parallel Channel、Fib Fan、Extension 或其它绘图工具语义。

## Decisions

1. **在当前绘图区坐标计算通道。** 每次绘制先将三个 UTC/raw-price 锚点映射到当前 x/y。A、B 定义屏幕基线；在 C 的 x 位置线性求基线 y，C 与该 y 的有符号纵向差为 offset。ratio `r` 的 level 是基线在相同 x 处加 `r × offset`，并投影到右边缘。y 坐标已包含当前价格轴变换：常规/百分比/指数化为空间仿射映射，对数为 log-price 映射。相比固定像素通道，这种方式随原始锚点和当前轴重算，且符合图表按 bar-index 排列时间的投影。

2. **使用固定默认 levels，不增加设置 UI。** 默认 ratio 为 `0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618`。ratio 0 为基线，ratio 1 经过偏移锚点。各线从基线起点投影到绘图区右边缘并显示 ratio/价格标签。用户未被要求编辑 level 表，因此不新增 settings dialog。

3. **存储原始三锚点。** 绘图对象保存 UTC 时间和原始价格，派生 level 不持久化。主渲染与 hit-testing 共用同一组 channel paths，避免标签、命中和视觉线在价格轴变换时分离。

4. **按有效三点提交。** A/B 时间必须严格递增；C 的变换 offset 必须有限且非零。对数模式要求三锚点价格为正。无效的第三点不提交对象或 history step；Escape 清除未提交预览。

5. **复用现有 drawing lifecycle。** `fibonacciChannel` 进入 DrawingType、LeftToolbar 和 Quick Search，采用三阶段预览并交给通用选择/移动/history/layout 机制。新工具为 package 的 UI 功能，添加 minor changeset；不引入依赖或公开类型。

## Risks / Trade-offs

- [Risk] 对数模式中的零/负价格无法计算 level。→ 不提交无效 channel，并在测试中覆盖不合法锚点。
- [Risk] 第三锚点离基线很近会使 levels 重叠。→ 仍保留有效的微小非零 offset，不加任意像素阈值；命中测试使用既有屏幕容差。
- [Trade-off] 不支持用户自定义 ratios。→ 采用常见默认比例，后续若需要可独立增加设置能力。

## Migration Plan

新增 channel 几何 helper 和单测，接入绘图工具、renderer、hit-testing、Quick Search 与 chart interaction；验证 history/layout/lifecycle，更新 README 和 minor changeset。未运行 scratch consumer project。
