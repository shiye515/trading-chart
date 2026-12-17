# Proposal

## Why

顶栏的 Snapshot 按钮目前不可用，用户无法保存或分享本地图表的图像。布局保存/加载已完成，下一步启用本地快照导出，使蜡烛、坐标轴与绘图可下载或复制，而无需调用外部服务。

## What Changes

- 启用 Snapshot 菜单，提供 Download image 与 Copy image 两项；菜单遵循现有键盘、焦点及视口翻转规则。
- 使用当前两层 Canvas 合成 PNG，并按设备像素比保留清晰度；图片只包含 Canvas 绘制的图表区域，不包含工具栏、HTML 图例与事件标记。
- 浏览器不支持图像剪贴板时禁用 Copy image；捕获、下载或复制失败时显示可访问的状态提示，不改变图表。
- Package：`@shiye515/trading-chart`；不新增公开 API、manifest 字段或依赖；增加 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：启用 Snapshot 菜单与本地图像输出，移除 Snapshot 的不可用状态。

## Impact

影响 Snapshot toolbar/menu、Canvas 合成与 PNG 文件/剪贴板输出、无障碍状态提示、测试、Playground、README 和 `.changeset/`。

## Non-Goals

不实现服务器上传、分享链接、社交发布、PDF、整个工具栏截图或 HTML 图例/事件标记合成；不改变行情、布局或绘图数据。
