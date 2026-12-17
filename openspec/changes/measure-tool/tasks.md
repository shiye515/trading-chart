# Tasks

## 1. Measurement math

- [x] 1.1 新建 `src/components/TradingChart/measurement.ts`，计算有符号价格差、百分比、两端主图 K 线间隔、UTC 时间跨度及可选 tick 数；新建 `measurement.test.ts` 覆盖方向、零价、缺失/错开 bar 和 tick 元数据。

## 2. Measurement overlay

- [x] 2.1 在 `src/components/TradingChart/renderer.ts` 的交互图层绘制测量范围、连接线、端点和边界内读数；更新 `renderer.test.ts` 覆盖上涨/下跌、标签裁切、无 crosshair 时的固定测量和缩放重投影。

## 3. Measure interaction

- [x] 3.1 在 `src/components/TradingChart/drawings/types.ts` 和 `ui/LeftToolbar.tsx` 启用 Measure 模式；在 `TradingChart.tsx` 接入指针拖动、释放固定、新拖动替换、Escape/切换工具清除及 pinch 取消，并确保测量不进入绘图历史或布局。
- [x] 3.2 更新 `LeftToolbar.test.tsx`、`TradingChart.test.tsx` 覆盖激活状态、静态数据和 Datafeed 图表、鼠标/触摸测量、Escape、工具切换、测量不影响 undo/layout，运行对应测试。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` Measure 用法说明，新增 `.changeset/measure-tool.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地离线 Playground 用鼠标完成两点测量，检查释放后的 pin、缩放后锚定和 Escape；读数、触摸/pinch、新测量替换由 measurement/renderer/root tests 覆盖；截图存入本 change 并记录结果。
  - 使用 `http://localhost:5174/` 的 24x7 synthetic Datafeed。点击 Measure 后拖动显示 Overlay；释放后仍保持，滚轮缩放后工具仍处于 Measure 状态且 Overlay 重绘；Escape 清除并返回 Cursor。撤销仍不可用。触摸/pinch、替换测量和差值/百分比/bar/time/tick 标签由单测覆盖。截图：`measure-ruler-pinned.png`、`measure-after-zoom.png`；临时测量已通过刷新清除。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check`、`openspec validate measure-tool --strict`、`openspec validate --specs` 与 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 通过：lint 0 warning/error、格式/typecheck/build 通过，66 个测试文件、656 个单测和 10 个 package tests 通过；publint/attw 无问题（publint 仅建议补 `engines.node`）。严格 change 校验有效，全量 specs 3/3 通过，另有两条非阻断长文本提示；`git diff --check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
  - `pnpm check` 通过：lint 0 warning/error、格式/typecheck/build 通过，66 个测试文件、656 个单测和 10 个 package tests 通过；publint/attw 无问题（publint 仅建议补 `engines.node`）。strict change 校验有效，全量 specs 3/3 通过，另有两条非阻断长文本提示；`git diff --check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
