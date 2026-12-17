# Proposal

## Why

目前图表只显示价格与成交量，分红、财报等事件无法与历史行情对应。路线图已完成 session 和时区基础，下一步为 feed 数据增加可视标记，便于在蜡烛与时间轴上识别事件。

## What Changes

- 为 Datafeed 增加可选标记能力标志、`getMarks`/`getTimescaleMarks` 异步方法及 UTC 毫秒范围请求。
- 新增公开 `ChartMark`、`TimescaleMark`、`MarkRequest` 类型；显示 K 线圆形标记和时间轴形状标记，提供可访问的纯文本详情提示。
- 仅在 feed 明确声明支持时请求标记；静态数据和现有未声明支持的 feed 不受影响。标记加载失败或旧请求过期时保持行情可用。
- Package: `@shiye515/trading-chart`。公开 API 增加可选方法、配置和类型；不改发布 manifest、不加依赖，增加 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：Datafeed 标记契约、K 线/时间轴标记、提示与交互。
- `packaging/npm-package`：在 ESM 与 CommonJS 类型声明中导出标记类型。

## Impact

影响 Datafeed、包根导出、可见时间窗的标记查询、Canvas/时间轴布局、标记命中与提示、Playground、测试、README 和 `.changeset/`。

## Non-Goals

不编辑或持久化标记、不支持 HTML 自定义提示、外部图片 URL、静态 `data` 标记、新闻流、倒计时或完整公司行动日历。
