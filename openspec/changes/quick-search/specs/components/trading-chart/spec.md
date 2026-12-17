# components/trading-chart Specification (delta)

## MODIFIED Requirements

### Requirement: 顶栏

组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种搜索、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL 带悬停提示，其文字与 `aria-label` 一致。Quick search SHALL 在浏览器中可用；Save chart layout 与 Chart layouts 按布局存储可用性决定状态；Snapshot 按 Canvas PNG 导出能力决定状态。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示当前品种代码

#### Scenario: 可用对话框入口
- **WHEN** 在浏览器中渲染 `TradingChart`，Canvas 导出与布局存储均可用
- **THEN** 品种搜索、指标、设置、Quick search、Snapshot、Save chart layout 和 Chart layouts 入口可用，其余尚未实现的顶栏工具保持禁用

#### Scenario: 快照入口独立于布局存储
- **WHEN** 浏览器支持 Canvas 图像导出且 `layoutStorage` 为 `null`
- **THEN** Snapshot 入口可用，Save chart layout 与 Chart layouts 入口不可用

### Requirement: 后续阶段才可用的控件

对比、指标模板、斐波那契、形态、预测测量、标注、图标、测量和放大 SHALL 继续为不可用控件。Timezone 与 Session 入口在有可选择时区/有效 session 时 SHALL 可用；缺少有效 session 时 Session 入口显示 All hours 且不可用。光标选择、趋势/水平线/射线/矩形绘图、磁吸、保持绘图模式、锁定、隐藏、清除和对象树 SHALL 按本变更绘图规则可用。撤销和重做 SHALL 在未实现历史记录时保持不可用。Save chart layout 与 Chart layouts 在布局存储被显式禁用，或未提供自定义适配器且浏览器本地存储不可用时 SHALL 不可用并提供提示。Snapshot 仅在运行环境不支持 Canvas PNG 导出时不可用。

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

### Requirement: Quick search dialog and shortcut

Quick search 按钮 SHALL 打开名为 Quick search 的可访问对话框；当焦点位于图表内且不在文本编辑控件中时，Ctrl+K 或 Meta+K SHALL 打开同一对话框。Quick search SHALL 可在没有 Datafeed 时使用，不得因打开或输入查询调用行情源。

#### Scenario: 从工具栏打开 Quick search
- **WHEN** 激活 Quick search 按钮
- **THEN** 打开名为 Quick search 的 dialog，搜索框获得焦点

#### Scenario: 键盘快捷键
- **WHEN** 焦点位于图表内的非编辑控件，按 Ctrl+K 或 Meta+K
- **THEN** 打开 Quick search dialog 并聚焦搜索框

#### Scenario: 输入控件不触发快捷键
- **WHEN** 焦点位于输入框、文本域或可编辑内容时按 Ctrl+K 或 Meta+K
- **THEN** Quick search 不打开且输入内容不被替换

### Requirement: Quick search catalog and filtering

Quick search SHALL 将当前已实现且可用的操作分为 Drawings、UI settings、Functions 三组。输入变化时 SHALL 对本地操作名称及别名执行不区分大小写的即时筛选；搜索 SHALL 不查询行情符号、K 线或远程服务。未实现或当前不可用的操作不得列为可执行结果。

#### Scenario: 搜索绘图工具
- **WHEN** 输入 `ray`
- **THEN** Drawings 组显示 Ray 操作，其他不匹配结果不显示

#### Scenario: 搜索设置入口
- **WHEN** 输入 `appearance`
- **THEN** UI settings 组显示 Appearance 设置入口

#### Scenario: 搜索无匹配项
- **WHEN** 输入与所有可用操作均不匹配的查询
- **THEN** 显示无结果提示且不改变图表

#### Scenario: 不搜索品种或行情
- **WHEN** 在无 Datafeed 的图表输入 `ACME`
- **THEN** Quick search 不发起行情搜索，Symbol search 仍由独立入口提供

### Requirement: Quick search action dispatch

选择 Quick search 结果 SHALL 关闭搜索对话框并执行对应的现有图表操作。绘图结果 SHALL 只切换到对应工具模式，不立即创建对象；UI settings 结果 SHALL 打开对应设置位置；Functions 结果 SHALL 调用对应的已实现操作。

#### Scenario: 选择绘图结果
- **WHEN** 选择 Ray
- **THEN** Quick search 关闭且 Ray 成为活动绘图工具，图表中尚未创建对象

#### Scenario: 选择日期函数
- **WHEN** 选择 Go to date
- **THEN** Quick search 关闭并打开 Go to date 对话框

#### Scenario: 选择 UI 设置
- **WHEN** 选择 Appearance
- **THEN** Quick search 关闭并打开 Chart settings 的 Appearance 标签
