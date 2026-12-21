# Tasks

## 1. Bollinger %B calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 %B，default Length/Deviation 20/2；在 `builtins.test.ts` 验证 formula、warm-up、flat bands、below/above band output、invalid windows 和 numeric safety，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `bollingerPercentB` ID、inputs、single line 和 separate pane，运行相关 tests。

## 2. Reference pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 axis includes 0/1, references, and overshoot values，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、Length/Deviation 设置、data revision、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Bollinger %B"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in table and formula note, add `.changeset/bollinger-percent-b-indicator.md` minor changeset, then run `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 %B、修改 Length/Deviation、切换 interval 并恢复 layout；确认0/1 references 和越界值可见，截图存入本 change 并记录结果。
  - 使用内存适配器设置 Length=5、Deviation=0.5；5m %B 为 0.9669，1h 为 −0.6666，验证了低于 0 的越界输出；高于 1 的保留由公式和 renderer tests 验证。布局恢复后回到 5m，参数恢复为 5/0.5，最后返回默认 DEMO。截图：`percent-b-playground.png`、`percent-b-hourly.png`、`percent-b-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate bollinger-percent-b-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、915 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
