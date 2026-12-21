# Tasks

## 1. IANA timezone and session parsing

- [x] 1.1 在 `src/components/TradingChart/timeZones.ts` 实现 IANA 校验、`Exchange`/UTC 解析和本地时间格式化；用 `timeZones.test.ts` 覆盖 New York 冬/夏时、DST 回拨两个 01:30 的偏移区别、无效标识回退和运行时 zone 列表回退，运行 `pnpm test timeZones.test.ts`。
- [x] 1.2 在 `src/components/TradingChart/sessions.ts` 解析 `24x7` 及 `HHmm-HHmm[:days]` 多时段表达式，并实现按 Exchange timezone 判断有效分钟。用 `sessions.test.ts` 覆盖边界开闭、周日到周六、隔夜、多时段、DST 和非法字符串 fail-open，运行 `pnpm test sessions.test.ts`。

## 2. 本地时区时间轴

- [x] 2.1 更新 `ticks.ts` 与 `renderer.ts`，让时间轴日期/月份字段和十字光标时间标签使用显示时区；不改 UTC timestamps、price mapping 或 Go To UTC 解析。更新 `ticks.test.ts`、`renderer.test.ts` 验证小时、跨日/月、DST 和 timezone label，运行 `pnpm test ticks.test.ts renderer.test.ts`。
- [x] 2.2 扩展 `ui/BottomToolbar.tsx`，Timezone 打开可搜索的 `TimezoneDialog.tsx`，Session 使用 `SessionMenu.tsx` 单选 Regular/Extended。测试 Exchange/UTC/IANA 选择、键盘搜索、无效 session disabled、24x7 和静态数据 All hours，运行 `pnpm test BottomToolbar.test.tsx TimezoneDialog.test.tsx SessionMenu.test.tsx`。

## 3. Regular/Extended 数据生命周期

- [x] 3.1 更新 `useDatafeed.ts` 缓存有效一分钟源数据，并在 `aggregateMinutes` 前依据 session mode 筛选；Regular 过滤出交易时段分钟，Extended 保留 feed 全部分钟。`useDatafeed.test.tsx` 覆盖分页补足 650 个有效桶、`noData`、不重复历史请求、同分钟修订、盘外 tick 和切换模式不重订阅，运行 `pnpm test useDatafeed.test.tsx`。
- [x] 3.2 在 `TradingChart.tsx` 加入实例内 display timezone/session state；feed 默认 Exchange/Regular（有效 session 时），静态/24x7 默认 UTC/All hours；时区变化只重绘，session 变化重算 bars/indicators 并尽可能保留 UTC 视野。测试 symbol 切换的 Exchange 重置、显式 IANA 保留、指标同步和 Go To 仍为 UTC，运行 `pnpm test TradingChart.test.tsx`。

## 4. 文档、浏览器验收与质量门禁

- [x] 4.1 更新 `README.md` 说明时区、session 语法与 Regular/Extended 规则，新增 `.changeset/market-time.md`；运行 `pnpm format:check`。
- [x] 4.2 在 Playground 验收 UTC/Exchange/IANA、DST 标签、Regular/Extended、24x7/静态模式和指标重算，记录样例与浏览器差异。
- [x] 4.3 运行 `openspec validate market-time --strict` 和 `pnpm check`，确认完整质量门禁通过。

### Playground 验收记录

2026-12-15 在 `Exchange session` 模式默认显示 `America/New_York` 与 Regular；最近 fixture 为 78 根 5m K 线。切换 Extended 后显示 830–832 根（该离线 feed 按当前时钟更新分钟），选择 `Asia/Tokyo` 后数量不变，回 Regular 后为 78，证明显示时区与交易日历独立。切换 UTC/东京时主 Canvas data URL 改变，表明时间轴完成重绘；Hook 测试确认过滤切换不重复请求历史或订阅。

24x7 模式显示 650 根并禁用 Session；静态模式显示 80 根并显示 All hours。暗色 Tokyo/Extended 下视口为 960×884，无溢出，控制台异常 0。DST 回拨中两个 01:30 的 GMT-4/GMT-5 区别由 `timeZones.test.ts` 自动化测试验证。[暗色、Tokyo、Extended session](</var/folders/2j/gccg08w536l58ypvdpxq5ff00000gn/T/ego-browser-shot-327683.png>) · [静态模式](</var/folders/2j/gccg08w536l58ypvdpxq5ff00000gn/T/ego-browser-shot-329373.png>)。
