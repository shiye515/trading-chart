# components/trading-chart Specification (delta)

## MODIFIED Requirements

### Requirement: 顶栏
组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种搜索、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL 带悬停提示，其文字与 `aria-label` 一致。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示当前品种代码

#### Scenario: 可用对话框入口
- **WHEN** 渲染 `TradingChart`
- **THEN** 品种搜索、指标和设置入口可用，其余尚未实现的顶栏工具保持禁用

### Requirement: 后续阶段才可用的控件
对比、指标模板、保存、布局管理、快速搜索、快照、除对象树外的绘图工具、时区和交易时段 SHALL 标记 `aria-disabled="true"`，忽略点击、跳过 Tab、降低不透明度并提示暂不可用。撤销与重做在历史为空时不可用。指标选择器入口 SHALL 可用；对象树及日期跳转入口 SHALL 可用；价格轴控件按价格轴规则启用。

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
- **WHEN** 点击对比、保存或任一尚未接入的绘图工具
- **THEN** 图表状态不变，控件仍带不可用提示

#### Scenario: 指标选择器空状态
- **WHEN** 打开指标选择器而当前构建尚未包含指标定义
- **THEN** 对话框说明尚无可添加指标，不提供可选条目

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下依次排列：光标、趋势线、斐波那契回调、形态、预测与测量、几何形状、标注、图标；测量、放大；磁吸、保持绘图模式、锁定全部绘图、隐藏全部绘图；删除全部绘图；对象树固定在底部。同组按钮连续排列，组间以分隔线分隔。绘图区左边缘 SHALL 有收起按钮。除对象树外，绘图操作 SHALL 为不可用。对象树 SHALL 打开对象树面板。

#### Scenario: 工具栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 左侧工具栏的工具按原有顺序出现，对象树可用，其余工具不可用

#### Scenario: 收起与展开
- **WHEN** 激活收起按钮后再次激活展开按钮
- **THEN** 工具栏先不再渲染，再次激活后恢复

#### Scenario: 打开对象树
- **WHEN** 激活对象树
- **THEN** 打开对象树对话框；无对象时显示空状态

### Requirement: 底栏
绘图区下方 SHALL 有高 38px 的底栏，顶部有 1px 分隔线。左侧依次为范围标签 `5y`、`1y`、`6m`、`3m`、`1m`、`5d`、`1d` 和可用的日期跳转按钮；右侧依次为时区、交易时段、分隔线、百分比、对数、自动缩放。

#### Scenario: 底栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 底栏按上述顺序显示 7 个范围标签、跳转、UTC、Regular、`%`、`log` 与 `auto`，且日期跳转可用

#### Scenario: 日期跳转入口
- **WHEN** 激活日期跳转按钮
- **THEN** 打开日期与时间输入对话框

#### Scenario: 范围标签提示
- **WHEN** 查看底栏 `1d` 标签
- **THEN** 其悬停提示为 `1 day in 1 minute intervals`

## ADDED Requirements

### Requirement: 模态对话框
图表对话框 SHALL 有唯一的 `dialog` 可访问名称，打开时焦点进入对话框，Tab 焦点保持在对话框内，Escape 或关闭按钮关闭并将焦点返回触发按钮。同一实例至多打开一个对话框；切换到其他图表菜单或对话框时关闭当前对话框。

#### Scenario: 焦点与关闭
- **WHEN** 对话框打开后按 Escape
- **THEN** 对话框关闭且焦点回到打开它的按钮

#### Scenario: 对话框互斥
- **WHEN** 对话框打开后从其他图表入口打开另一个面板
- **THEN** 仅保留最后打开的面板

### Requirement: 品种搜索与数据切换
品种搜索 SHALL 提供有名称的搜索框并调用当前 `datafeed.searchSymbols(query)`，显示匹配的品种、描述和交易所；选择结果后使用其 symbol 解析品种并切换行情。输入变化、失败或过期响应 SHALL 不得让旧结果覆盖当前查询。未提供行情源时对话框说明搜索不可用，不发起网络请求。显式 `symbol` 属性变化 SHALL 同步当前选择。

#### Scenario: 搜索并选择品种
- **WHEN** 输入匹配词并选择一项结果
- **THEN** 关闭搜索对话框，图表切换到该 symbol 的数据和元数据，并恢复该数据集的默认视野

#### Scenario: 过期查询
- **WHEN** 较早搜索请求在较新请求之后返回
- **THEN** 较早响应不替换当前查询结果

#### Scenario: 没有行情源
- **WHEN** 无 `datafeed` 时打开搜索
- **THEN** 显示本地数据不支持搜索的说明，图表数据不变且不请求网络

### Requirement: 图表设置
设置对话框 SHALL 有 `Symbol`、`Status line`、`Scales`、`Appearance` 四个标签页，支持方向键切换并正确标识当前页。Symbol 页 SHALL 显示当前品种元数据；Status line 页 SHALL 控制图例中的价格和成交量字段显隐；Scales 页 SHALL 反映并修改现有价格轴模式、自动、倒置和轴侧状态；Appearance 页 SHALL 选择 light 或 dark 主题。关闭后本图表内这些设置 SHALL 保留。

#### Scenario: 切换标签与更改状态行
- **WHEN** 在 Status line 关闭成交量，再切到另一个标签
- **THEN** 图例隐藏成交量行且设置保留

#### Scenario: 设置与工具栏同步
- **WHEN** 在 Scales 页选择倒置或在 Appearance 页选 dark
- **THEN** 价格轴菜单或底栏状态同步，图表按 dark 主题重绘且视野不变

### Requirement: 指标选择器与对象树空状态
指标选择器 SHALL 可打开、可搜索并以可访问名称呈现尚未实现的指标能力；未接入指标计算的条目不得被当作已添加。对象树 SHALL 显示当前实例的绘图对象，空集合时给出空状态提示；对象树不创建或修改绘图。

#### Scenario: 指标尚未接入
- **WHEN** 在指标选择器查询一个尚未实现的指标
- **THEN** 显示无可用指标结果，图表和图例不变

#### Scenario: 无绘图对象
- **WHEN** 打开空图表的对象树
- **THEN** 显示无绘图对象提示，且不创建绘图对象

### Requirement: 跳转日期
日期跳转对话框 SHALL 接收本地图表时间格式可表达的 UTC 日期和时间。确认后在当前周期与品种历史中定位至不晚于目标时间的最近 K 线，并将其置于绘图区中央附近；目标超出已加载行情范围时，先请求相应历史。跳转 SHALL 保留价格轴设置，取消日期输入不改变图表。

#### Scenario: 跳转到可见历史之外
- **WHEN** 在 feed 模式提交比当前最早记录更早的有效日期
- **THEN** 请求历史并在目标 K 线载入后将其显示在窗口中

#### Scenario: 取消跳转
- **WHEN** 关闭对话框而未确认
- **THEN** 视野和范围标签保持不变
