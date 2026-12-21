# Tasks

## 1. Time-zone geometry

- [x] 1.1 在 `drawings/coordinates.ts` 暴露内部 time/index 映射，并在 `drawings/fibonacciTimeZones.ts` 实现 zone indices；在 `fibonacciTimeZones.test.ts` 验证 bar-slot 间距、方向、未来映射、无效与重合锚点只留 zone 0。

## 2. Drawing integration

- [x] 2.1 在 `drawings/types.ts`、`renderer.ts`、`hitTest.ts` 和 `layoutState.ts` 接入 `fibonacciTimeZones`；在 renderer/hit/layout tests 验证垂直 guides、标签、未来裁切和序列化。
- [x] 2.2 在 `LeftToolbar.tsx` 和 `quickSearchCommands.ts` 添加入口；在 toolbar/search/root tests 验证两点预览、提交、Escape、编辑和 history。

## 3. Documentation and package

- [x] 3.1 更新 README Fibonacci tools，新增 `.changeset/fibonacci-time-zones-tool.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 创建两组 Time Zones，切换周期并验证线位按 bar-index 对齐且未来 zones 会绘制；保存截图并恢复默认 DEMO。
  - Playground 5m 与 1h 下均保留两组向前/向后 Time Zones，Object Tree 显示两项；最后恢复默认 24×7 DEMO。截图：`fibonacci-time-zones-5m.png`、`fibonacci-time-zones-1h.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate fibonacci-time-zones-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：79 个测试文件、1017 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。Specs validator 提示归档会遇到已同步的 ADDED requirement；按项目约束保留未归档 change。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
