# Tasks

## 1. Zoom selection math

- [x] 1.1 新建 `src/components/TradingChart/zoomSelection.ts`，将两个 time/price anchors 转成可用 viewport 与 raw price range；新建 `zoomSelection.test.ts` 覆盖反向端点、同一时间/价格、缺少 bars 和范围边界，运行 `pnpm test zoomSelection.test.ts`。

## 2. Toolbar mode

- [x] 2.1 在 `src/components/TradingChart/drawings/types.ts` 加入暂态 `zoomIn` tool 并启用 `ui/LeftToolbar.tsx` 按钮；更新 `LeftToolbar.test.tsx` 覆盖启用、激活态和返回 Cursor，运行 `pnpm test LeftToolbar.test.tsx`。

## 3. Pointer integration

- [x] 3.1 在 `TradingChart.tsx` 接入区域预览、释放后的时间/价格适配、8px 最小尺寸、Escape/工具切换取消和 pinch 取消；更新 `TradingChart.test.tsx` 覆盖鼠标、触摸、价格轴模式保持、无效选区无变化及不创建绘图历史，运行对应 root tests。

## 4. Documentation and versioning

- [x] 4.1 在 `README.md` 描述 Zoom in 区域放大及取消行为，新增 `.changeset/zoom-in-tool.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地 Playground 以鼠标框选一段图表，检查预览、时间与价格范围放大、重复选区、Escape 和无效短拖动；截图存入本 change 并记录结果。
  - 使用 `http://localhost:5174/` 的 24x7 synthetic feed。框选后 Zoom in 保持激活、自动价格缩放关闭且主画布重绘；第二次框选正常工作。8px 以下短拖动没有改变主画布，Escape 清除预览并返回 Cursor。截图：`zoom-in-playground.png`、`zoom-in-repeat.png`；页面已刷新恢复默认 DEMO 状态。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate zoom-in-tool --strict`；将 Zoom in delta 同步到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 通过：lint 0 warning/error、格式/typecheck/build 通过，69 个测试文件、677 个单测和 10 个 package tests 通过；publint/attw 无阻断问题（publint 建议补 `engines.node`）。strict change 校验有效；全量 specs 3/3 通过，另有两条非阻断长文本提示；`git diff --check` 和 `pnpm format:check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
