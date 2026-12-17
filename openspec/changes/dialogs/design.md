# Design

## Context

顶栏的 Symbol search、Indicators、Settings、左栏 Object tree 与底栏 Go to 当前只占位。Datafeed 已提供异步 `searchSymbols` 与品种切换；周期和价格轴有本地状态；图例是独立组件；Menu 已有键盘焦点和全屏 portal 处理。指标定义和绘图对象模型尚未实现。

## Goals / Non-Goals

**目标** 让有后端的品种搜索、现有状态可编辑设置和日期定位可工作；其他入口显示准确且可访问的空状态。

**非目标** 不计算指标、不创建或编辑绘图、不新增网络服务和公开 API，也不将 UI 入口误作实现能力。

## Decisions

- 用一个共享 Dialog 原语管理模态语义、portal、焦点陷阱、Escape、关闭按钮和触发点焦点归还；不用多个临时弹窗实现，以免焦点行为分叉。全屏时 portal 到当前 fullscreenElement，沿用菜单现有约定。
- Symbol search 按查询序号丢弃过期结果，选择已存在 Datafeed 的候选并触发当前实例 symbol 切换。没有 feed 时仍可解释为什么不可搜索，不访问网络。选择覆盖 `symbol` 当前显示值直到父属性改变；不加回调属性。
- 设置只写本实例内部状态。Status line 仅控制 OHLC 和 volume 可见性；Scales 调用现有轴状态动作；Appearance 更新实例主题覆盖，父级 `theme` 值变化时清除覆盖。Symbol 页只展示元数据，暂不伪装成可编辑字段。标签用原生 button 和 roving focus，避免 tab 库。
- Indicator picker 暂为可搜索空列表/阶段提示，选择项不会触发任何图表状态。Object tree 从空对象数组渲染空状态；不预建绘图模型。两者复用同一 Dialog，但保留之后接入真实数据的组件边界。
- Go to 使用本地 `datetime-local` 字段并明确标为 UTC。目标落在现有 bars 中时定位邻近K线，feed 模式通过历史目标参数加载目标时段后再应用视口；数据数组和不支持的时段不给出虚假跳转，取消不动视图。避免直接 set 一次性 viewport 后让后续历史响应覆盖它，因此以挂起目标时间作为分页完成后的唯一应用输入。

## Risks / Trade-offs

- 父级主题或品种属性更新与本地交互并发 → 属性改变时清除相应本地覆盖，组件受控输入保持优先。
- 屏幕阅读器和键盘可能遗失模态焦点 → 测试焦点陷阱、Escape、关闭后归还与同实例互斥。
- 指标/对象树现在没有数据模型 → 明确提示暂无实现，不显示虚构条目；下游 `indicators` 与 `drawings` 变更再激活选项。
- UTC 与用户本地时区习惯不同 → 输入标签和帮助文案显式注明 UTC。

## Migration Plan

无需迁移公开 API。原有 class、menu、价格轴、datafeed 与主题用法继续有效；只有原来禁用的入口获得对应行为。发布 minor changeset。

## Verification Notes

目前通过源代码检查已确认 feed 查询方法、价格轴状态、Menu portal 约定与图例节点结构；此设计未运行临时代码验证，实施测试和浏览器走查负责验证上述行为。
