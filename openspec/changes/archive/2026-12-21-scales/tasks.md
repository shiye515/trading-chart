# Tasks

## 1. 坐标与绘制

- [x] 1.1 在 `src/components/TradingChart/scale.ts` 和 `ticks.ts` 实现四种模式、正逆映射、倒置、刻度和退化范围处理。运行 `pnpm test scale.test.ts ticks.test.ts` 验证换基准、等比等距、空值和非正价格。
- [x] 1.2 在 `renderer.ts` 接入左右布局及统一映射，运行 `pnpm test renderer.test.ts` 验证 13 种样式、平均 K 线、倒置基线、成交量、裁剪、光标及最新价。

## 2. 交互和外壳

- [x] 2.1 在 `TradingChart.tsx` 接入轴状态、手势分区、指针捕获和复位，调整 `styles.ts` 中图例位置。运行 `pnpm test TradingChart.test.tsx` 验证左右命中、拖出取消、冻结与复位、时间锚点和范围高亮。
- [x] 2.2 接通 `ui/BottomToolbar.tsx`，更新禁用断言，运行 `pnpm test BottomToolbar.test.tsx TradingChart.test.tsx` 验证模式互斥、自动状态、无效模式回退与外部数据。
- [x] 2.3 扩展 `ui/Menu.tsx` 并新增 `ui/PriceScaleMenu.tsx`，在 `TradingChart.tsx` 接入右键及键盘入口。运行 `pnpm test Menu.test.tsx TradingChart.test.tsx` 验证定位、焦点、菜单互斥、移轴和底栏同步。
- [x] 2.4 在 `README.md` 说明轴操作、基准与限制，添加 `.changeset/scales.md`，核对包名、用户可见变化和公开导出不变。

## 3. 集成验收

- [x] 3.1 在本地 playground 按 `openspec/changes/scales/specs/components/trading-chart/spec.md` 走查亮暗主题、窄屏及全屏中的轴菜单、纵拖、双击与样式联动，确认标签无遮挡、时间范围不误变。
- [x] 3.2 运行 `pnpm check`，确认全部检查通过。

### 验收记录

2026-12-15 在 960×884 下实测常规、百分比、对数与指数化，右轴菜单跟随底栏。切到暗色、倒置并移至左侧后，纵拖关闭自动，双击恢复，1d、1m、log 保持。切换基线后 Shift+F10 聚焦当前模式，Escape 归还焦点。720×640 复测图例换行与主题切换位置，页面无横向和纵向溢出。浏览器仍返回 fullscreenerror，原生全屏菜单保留待复测。`pnpm check` 通过 335 个单元测试和 4 个包测试。

2026-12-16 以 Ego Lite 在 1920×884、DPR 1 下复测：右轴右键菜单可用，百分比和对数互斥，移轴到左侧后左轴菜单仍可用，倒置状态同步；Baseline 样式切换保留对数模式。1d 选择后纵拖令自动缩放关闭，双击恢复自动，图表周期、范围高亮与 K 线数量保持。720×640 下页面无水平或垂直溢出。`Enter full screen` 仍触发 `fullscreenerror`，未能验证原生全屏内的轴菜单及 Esc 退出。

2026-12-16 后续人工验收：用户确认 p1 全屏态下轴菜单、纵拖、双击与样式联动均通过，标签无遮挡且时间范围未误变。首次 agent 点击触发的 `fullscreenerror` 未在人类操作中复现。
