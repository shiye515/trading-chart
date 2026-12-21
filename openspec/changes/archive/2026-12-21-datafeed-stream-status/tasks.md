# Tasks

## 1. Public stream status API and session lifecycle

- [x] 1.1 在 `datafeed.ts` 定义并导出 `DatafeedStreamStatus`，为 `subscribeBars` 增加 optional `onStatus` 参数；在 `index.ts`/barrels 和 `tests/package/layout-types.test.ts` 暴露并校验 ESM/CommonJS 类型，新增 `.changeset/datafeed-stream-status.md` minor changeset；运行 `pnpm build && pnpm test:package`。
- [x] 1.2 在 `useDatafeed.ts` 跟踪 streamStatus/subscription generation，收到 callback disconnected 或 `subscribeBars` throw 时标记断开；Retry 替换订阅并忽略旧 bars/status 回调、不重新请求历史。在 `useDatafeed.test.tsx` 验证 legacy callback omission、status transitions、sync throw、resubscribe、新 subscriberId、stale callbacks 与 history 不重取。

## 2. Accessible live update feedback

- [x] 2.1 在 `TradingChart.tsx`/`styles.ts` 为 primary stream disconnection 显示可访问 `Live updates disconnected` 状态和 `Retry live updates`；在 `TradingChart.test.tsx` 验证保留历史、retry connected 清除提示，更新 README callback 与 legacy provider 说明并运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate datafeed-stream-status --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1235 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
