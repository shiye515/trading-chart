# components/trading-chart Specification (delta)

## MODIFIED Requirements

### Requirement: 顶栏

组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种搜索、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL 带悬停提示，其文字与 `aria-label` 一致。Snapshot SHALL 在浏览器支持 Canvas 图像导出时可用，与布局存储状态无关；Save chart layout 与 Chart layouts 按布局存储可用性决定状态。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示当前品种代码

#### Scenario: 可用对话框入口
- **WHEN** 在浏览器中渲染 `TradingChart`，Canvas 图像导出可用且布局存储可用
- **THEN** 品种搜索、指标、设置、Snapshot、Save chart layout 和 Chart layouts 入口可用，其余尚未实现的顶栏工具保持禁用

#### Scenario: 快照入口独立于布局存储
- **WHEN** 浏览器支持 Canvas 图像导出且 `layoutStorage` 为 `null`
- **THEN** Snapshot 入口可用，Save chart layout 与 Chart layouts 入口不可用

### Requirement: 后续阶段才可用的控件

对比、指标模板、快速搜索、斐波那契、形态、预测测量、标注、图标、测量和放大 SHALL 继续为不可用控件。Timezone 与 Session 入口在有可选择时区/有效 session 时 SHALL 可用；缺少有效 session 时 Session 入口显示 All hours 且不可用。光标选择、趋势/水平线/射线/矩形绘图、磁吸、保持绘图模式、锁定、隐藏、清除和对象树 SHALL 按本变更绘图规则可用。撤销和重做 SHALL 在未实现历史记录时保持不可用。Save chart layout 与 Chart layouts 在布局存储被显式禁用，或未提供自定义适配器且浏览器本地存储不可用时 SHALL 不可用并提供提示。Snapshot 仅在运行环境不支持 Canvas PNG 导出时不可用。

#### Scenario: 不可用控件
- **WHEN** 点击上述不可用按钮
- **THEN** 图表状态不变，图表样式按钮仍可打开菜单

#### Scenario: 不可用切换控件显示激活态
- **WHEN** 某个切换控件在激活状态下不可用
- **THEN** 该控件同时具有 `aria-disabled="true"` 和 `aria-pressed="true"`，点击后状态不变

#### Scenario: 自动缩放初始激活
- **WHEN** 默认渲染图表
- **THEN** 自动缩放按钮可用且具有 `aria-pressed="true"`

#### Scenario: 尚未实现的控件
- **WHEN** 点击对比或任一尚未接入的工具
- **THEN** 图表状态不变，控件带不可用提示

#### Scenario: 指标选择器空状态
- **WHEN** 搜索没有匹配的已注册指标定义
- **THEN** 显示无可用指标的提示，不添加指标且图表保持不变

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

#### Scenario: 清除控件空状态
- **WHEN** 图表没有任何绘图对象
- **THEN** 清除全部绘图按钮不可用；光标、绘图、磁吸、锁定、隐藏及对象树按钮可用

#### Scenario: 布局存储不可用
- **WHEN** `layoutStorage` 为 `null`，或未提供自定义适配器且浏览器本地存储不可用
- **THEN** Save chart layout 与 Chart layouts 带有不可用状态，且不会读写浏览器存储

#### Scenario: Canvas PNG 导出不可用
- **WHEN** 运行环境不支持 Canvas PNG 导出
- **THEN** Snapshot 按钮带有不可用提示

## ADDED Requirements

### Requirement: 快照菜单

激活 Snapshot SHALL 打开 `menu`，提供 Download image 与 Copy image 两项，并遵循通用菜单的键盘、焦点、关闭和视口翻转行为。Copy image SHALL 仅在浏览器支持 PNG 图像剪贴板写入时可用。

#### Scenario: 打开快照菜单
- **WHEN** 激活可用的 Snapshot 按钮
- **THEN** 菜单包含 Download image 与 Copy image 两个 `menuitem`，并具有可访问名称

#### Scenario: 剪贴板不支持
- **WHEN** 浏览器不支持图像剪贴板写入
- **THEN** Download image 仍可用，Copy image 带有不可用状态与提示

### Requirement: 快照图像

快照 SHALL 以 PNG 表示当前已绘制的主画布与叠加画布内容，保留其像素清晰度；图像包含画布绘制的序列、量能、坐标轴、指标、绘图和十字光标，不包含工具栏、HTML 图例、HTML 事件标记、菜单或对话框，且不改变图表状态。

#### Scenario: 下载快照
- **WHEN** 在 Snapshot 菜单选择 Download image
- **THEN** 浏览器下载 MIME 类型为 `image/png` 的当前图表画布图像

#### Scenario: 复制快照
- **WHEN** 在支持 PNG 图像剪贴板写入的浏览器中选择 Copy image
- **THEN** 当前图表画布图像以 `image/png` 写入系统剪贴板

### Requirement: 快照失败反馈

Canvas 图像转换、下载准备或剪贴板写入失败时 SHALL 显示可访问的错误状态；失败不得改变图表数据、设置或可见时间范围。

#### Scenario: 图像转换失败
- **WHEN** 浏览器无法将当前画布转换为 PNG
- **THEN** 显示快照失败提示，图表状态保持不变

#### Scenario: 剪贴板拒绝写入
- **WHEN** 浏览器拒绝 Copy image 写入
- **THEN** 显示复制失败提示，图表状态保持不变
