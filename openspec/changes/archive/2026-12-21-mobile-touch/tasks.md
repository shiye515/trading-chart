# Tasks

## 1. Touch gesture model

- [x] 1.1 新建 `src/components/TradingChart/touchGestures.ts`：实现双指距离/中心点、长按与双击阈值判断等纯几何逻辑；新建 `touchGestures.test.ts` 覆盖捏合锚点、边界、取消和 tap 阈值，运行 `pnpm test touchGestures.test.ts`。
- [x] 1.2 更新 `TradingChart.tsx` 的 pointer state：按 `pointerId` 跟踪触点，接入单指平移/轴拖动、双指 pinch 优先级、预览取消和 `pointercancel` 清理；用 `TradingChart.test.tsx` 验证 pinch 缩放与图表状态，运行 `pnpm test TradingChart.test.tsx`。

## 2. Mobile tracking and drawing gestures

- [x] 2.1 在 `TradingChart.tsx` 实现长按 tracking/crosshair 保持、单击退出及价格轴长按；新建 `src/components/TradingChart/ui/TimeScaleMenu.tsx` 和对应测试验证 Reset chart view、Go to date、Escape/焦点恢复，运行 `pnpm test TradingChart.test.tsx TimeScaleMenu.test.tsx`。
- [x] 2.2 更新 `TradingChart.tsx` 绘图命中/拖动状态，实现触屏双击既有未锁定绘图后仅竖向移动价格锚点；扩展 `TradingChart.test.tsx` 覆盖双击阈值、时间锚点保持、锁定/隐藏对象拒绝操作，运行 `pnpm test TradingChart.test.tsx`。

## 3. Mobile controls and presentation

- [x] 3.1 新建 `TouchNavigationControls.tsx`，在触屏轻点时间轴时显示 Zoom in/Zoom out/Scroll left/Scroll right；更新 `styles.ts` 与 `styles.test.ts`，测试按钮可访问名称、显示/关闭和视窗动作，运行 `pnpm test TouchNavigationControls.test.tsx styles.test.ts`。
- [x] 3.2 更新 `Legend.tsx`、`IndicatorLegend.tsx`、`TradingChart.tsx` 与 `styles.ts`：窄屏触屏默认用紧凑图例，tracking 时显示完整读数；桌面显示不变。扩展相关 tests 和 `styles.test.ts`，运行 `pnpm test Legend.test.tsx IndicatorLegend.test.tsx styles.test.ts`。
- [x] 3.3 验证 390×844 与 768×1024 视口下 `styles.ts` 的工具栏滚动/收起、图表无横向溢出，且图表外页面仍可滚动；更新 Playground/README 说明移动交互。
  - Playground `?scroll-test` 实测：390×844 下文档宽度 390，顶栏 390/639、底栏 334/481 均在工具栏内横向滚动，绘图栏 507/686 可纵向滚动；页面触摸滚动 `scrollTop` 从 0 到 253，图表 canvas 像素未变。768×1024 下文档宽度 768、顶/底栏无横向溢出、绘图栏 624/686 可滚动；页面触摸滚动到 307，canvas 未变。截图：`mobile-touch-390x844.png`、`mobile-touch-768x1024.png`。已更新 Playground 的 `?scroll-test` host 与 README 移动交互说明。

## 4. Documentation and manual acceptance

- [x] 4.1 在 `README.md` 说明触控手势、导航按钮、移动端图例和页面滚动；新增 `.changeset/mobile-touch.md` minor changeset，运行 `pnpm format:check`。
- [x] 4.2 在 Playground 使用离线 DEMO，通过浏览器触控仿真手动验证 pinch、long press、tracking、轴菜单、双击移动、导航控件及窄屏布局；记录 390×844/768×1024 截图与偏差。
  - p1 离线 DEMO 在 390×844 / DPR 1 下完成 pinch（canvas 改变）、500ms 长按 tracking（抬指和 pointerleave 后保留，轻点退出）、价格/时间轴菜单、时间轴导航按钮和双击趋势线竖向移动；task2.2 单测确认时间锚点不变。768×1024 下也验证过工具栏尺寸与页面滚动。两种视口均无文档级横向溢出，图表外触摸滚动移动页面 `scrollTop`，canvas 不变。
  - 浏览器端 `Input.dispatchTouchEvent` 未触发应用 pointer handlers；手势验收在 Chrome 移动视口下通过 `pointerType="touch"` PointerEvent 仿真完成，页面滚动则通过 CDP touch 输入验证。截图：`mobile-touch-390x844.png`、`mobile-touch-768x1024.png`、`mobile-touch-tracking-390x844.png`、`mobile-touch-navigation-390x844.png`、`mobile-touch-drawing-move-390x844.png`。


## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate mobile-touch --strict` 与 `openspec validate --specs`，并将结果记录在本文件。
  - `pnpm check` 通过：60 个 unit test files、596 个 unit tests、10 个 package tests，以及 lint、format、typecheck、coverage、build 和 package checks 均通过。Publint 只有既有 `engines.node` 建议，没有 package errors。`openspec validate mobile-touch --strict` 通过；`openspec validate --specs` 3/3 通过；`git diff --check` 通过。
