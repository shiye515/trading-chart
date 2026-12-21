# Tasks

## 1. Price alert rules and context-menu creation

- [x] 1.1 在 `priceAlerts.ts` 实现 alert 类型、方向判断和单次 close-crossing 纯函数；在 `priceAlerts.test.ts` 验证 upward/downward/either、等于阈值、历史基线和 one-shot 状态。
- [x] 1.2 在 `ChartContextMenu.tsx` 增加 `Add price alert` / `Manage price alerts` 入口，并新增 alert 创建/管理对话框；在对应 UI tests 验证空数据禁用、阈值价格传入、方向选择与移除。

## 2. Chart rendering and trigger lifecycle

- [x] 2.1 在 `TradingChart.tsx` 管理 chart-local alerts、映射 context-menu 价格、处理后续 primary close crossings 和 source cleanup；在 `renderer.ts` 绘制 active alert lines，并在 `TradingChart.test.tsx` 验证越线 live status、source 变化清除、Replay 禁用和 price mode 下 raw threshold 位置。

## 3. Documentation and release note

- [x] 3.1 更新 README 说明本地越线提醒限制，并新增 `.changeset/local-price-alerts.md` minor changeset；运行 `pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate local-price-alerts --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：90 个测试文件、1183 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
