# components/trading-chart Specification (delta)

## MODIFIED Requirements

### Requirement: 组件挂载与根元素
`TradingChart` SHALL 渲染单个根元素，其类名列表以 `tc-chart` 开头并包含与当前主题
对应的修饰类（`tc-chart--light` 或 `tc-chart--dark`），随后将传入的 `className` 以
空格合并追加（去首尾与重复空白）。根元素 SHALL 铺满其父容器的宽度与高度，内部
依次布置：顶部为横跨全宽的顶栏；顶栏下方，左侧为左侧工具栏，右侧自上而下为
绘图区与底栏；绘图区占据顶栏与工具栏之外的剩余空间。

#### Scenario: 默认挂载
- **WHEN** 不带 props 渲染 `TradingChart`
- **THEN** 根元素存在且类名为 `tc-chart tc-chart--light`

#### Scenario: 追加类名
- **WHEN** 传入 `className="demo extra"`
- **THEN** 根元素类名为 `tc-chart tc-chart--light demo extra`

#### Scenario: 外壳布局
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏位于根元素顶部并横跨全宽，左侧工具栏位于顶栏下方并紧贴左边缘，底栏位于绘图区正下方，绘图区右侧紧贴根元素右边缘

### Requirement: 平移与缩放
组件 SHALL 支持在绘图区内水平拖拽平移可见范围，滚轮以指针位置为中心缩放可见 K
线数量；双击 SHALL 把视野复位为默认视野。用户平移或缩放后，底栏当前高亮的范围
标签 SHALL 取消高亮。

#### Scenario: 拖拽平移
- **WHEN** 按住并向左拖拽绘图区
- **THEN** 可见范围向更晚的 K 线移动

#### Scenario: 滚轮缩放
- **WHEN** 在绘图区上滚动滚轮
- **THEN** 可见 K 线数量减少或增多，缩放以指针位置为锚点

#### Scenario: 双击复位
- **WHEN** 先平移或缩放，再双击绘图区
- **THEN** 视野复位为默认视野（数据末尾约 650 根 K 线）

#### Scenario: 交互取消范围高亮
- **WHEN** 选中范围标签后拖拽或滚轮缩放绘图区
- **THEN** 该范围标签不再高亮

#### Scenario: 绘图拖动不平移图表
- **WHEN** 在绘图工具模式中拖动创建矩形
- **THEN** 添加矩形且横向时间视野不变

### Requirement: 数据来源
组件 SHALL 支持两种数据来源：传入 `data` 属性（按时间升序的 K 线数组）时渲染该
数据，`data` 变化时回到默认视野；未传入时使用内置合成演示数据——按当前周期
确定性生成的蜡烛序列，每个周期对应一个固定序列——不发起任何网络请求。

周期类控件（顶栏与图例的周期入口、底栏的范围标签）仅在以下任一情况可用：未
传入 `data`（图表自管数据），或同时传入受控的 `interval` 与 `onIntervalChange`
（由使用者提供与周期匹配的数据）。其余情况这些控件 SHALL 为不可用。

#### Scenario: 外部数据
- **WHEN** 传入包含三根 K 线的 `data`
- **THEN** 图表恰好渲染这三根蜡烛

#### Scenario: 外部数据更新
- **WHEN** `data` 属性变为另一个数组
- **THEN** 图表渲染新数组并以默认视野显示

#### Scenario: 内置演示数据
- **WHEN** 不带 `data` 渲染
- **THEN** 图表渲染出当前周期对应的非空合成蜡烛序列，且全程无网络请求

#### Scenario: 内置数据随周期变化
- **WHEN** 不带 `data` 渲染，并把周期从 `1h` 切换为 `5m`
- **THEN** 图表改为渲染 5 分钟周期的合成序列，K 线数量与 `1h` 周期时不同

#### Scenario: 周期控件不可用
- **WHEN** 传入 `data`，且未同时传入 `interval` 与 `onIntervalChange`
- **THEN** 周期按钮与全部范围标签为不可用

#### Scenario: 空数组优先
- **WHEN** 挂载时同时提供 `data={[]}` 和 `datafeed`
- **THEN** 图表为空，行情源没有收到调用，移除 `data` 后才开始读取行情

### Requirement: 尺寸自适应
组件 SHALL 监听绘图区尺寸变化并重新布局：画布 CSS 尺寸与绘图区一致，画布物理
像素尺寸等于 CSS 尺寸乘以设备像素比，重绘后内容无拉伸变形。

#### Scenario: 容器变宽
- **WHEN** 根元素宽度变大
- **THEN** 绘图区随之变宽，画布 CSS 宽度与绘图区一致，物理宽度按设备像素比缩放并重绘

#### Scenario: 工具栏收起
- **WHEN** 左侧工具栏被收起
- **THEN** 绘图区向左扩展并重绘

### Requirement: 无障碍与语义
绘图区元素 SHALL 具有 `role="img"` 与描述图表内容的 `aria-label`，其中包含品种
代码、周期与 K 线数量；根元素 SHALL 为 `role="group"`，并以品种代码作为其可访问
名称。外壳中的每个按钮 SHALL 具有非空的可访问名称（`aria-label`）。

#### Scenario: 无障碍标注
- **WHEN** 传入 `symbol="ACME"` 渲染 `TradingChart`（默认周期 `1h`）
- **THEN** 绘图区具备 `role="img"`，其 `aria-label` 包含 `ACME`、`1h` 与 K 线数量；根元素具备 `role="group"`，可访问名称包含 `ACME`

#### Scenario: 按钮可访问名称
- **WHEN** 渲染 `TradingChart`
- **THEN** 外壳中每个 `button` 都有非空的 `aria-label`

## ADDED Requirements

### Requirement: 主题切换
组件 SHALL 通过 `theme` 属性选择主题：`light`（默认）或 `dark`。画布内容（背景、
网格、蜡烛、成交量、坐标轴、十字光标）与外壳（工具栏、图例、菜单、提示）SHALL
使用同一主题的配色；主题变化 SHALL 触发重绘，且保持当前视野。

#### Scenario: 切换主题
- **WHEN** 以 `theme="dark"` 渲染，随后把 `theme` 改为 `"light"`
- **THEN** 根元素修饰类由 `tc-chart--dark` 变为 `tc-chart--light`，画布以对应主题的背景色重绘

#### Scenario: 保持视野
- **WHEN** 平移图表后切换主题
- **THEN** 可见 K 线范围不变

### Requirement: 顶栏
组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种（搜索图标 + 品种
代码）、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：
保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；
可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL
带悬停提示，其文字与 `aria-label` 一致。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示传入的品种代码

### Requirement: 后续阶段才可用的控件
功能尚未实现的控件（品种搜索、对比、图表样式、指标、指标模板、保存、布局
管理、快速搜索、设置、快照、全部绘图工具、对象树、跳转日期、时区、交易时段、
百分比、对数、自动缩放）SHALL 渲染为不可用：带有 `aria-disabled="true"`、不
响应点击、不进入 Tab 顺序、以降低的不透明度呈现，悬停提示说明暂不可用。撤销
与重做 SHALL 在撤销历史为空时不可用（本阶段不产生撤销历史）。切换类控件即使
不可用，SHALL 按真实状态显示激活底色（自动缩放默认激活）。

#### Scenario: 不可用控件
- **WHEN** 渲染 `TradingChart`
- **THEN** 上述控件均带有 `aria-disabled="true"`，点击后图表状态不发生变化

#### Scenario: 不可用切换控件显示激活态
- **WHEN** 渲染 `TradingChart`
- **THEN** 底栏的自动缩放按钮带有 `aria-disabled="true"` 与 `aria-pressed="true"`

### Requirement: 下拉菜单
所有下拉菜单 SHALL 遵循统一行为：

- 菜单展开在触发控件下方 2px 处并与触发控件左边缘对齐；下方空间不足时改为在
  上方展开并与下边缘对齐；超出视口时在水平方向内收。
- 打开时焦点移到当前选中项，没有选中项时移到首个可用项。
- ↑ 与 ↓ 在可用项之间循环移动焦点，Home 与 End 跳到首项与末项，Enter 或空格
  选中当前项并关闭，Escape 关闭并把焦点还给触发控件。
- 点击菜单外部、选中一项或窗口尺寸变化时关闭。
- 同一时刻最多展开一个菜单。

菜单 SHALL 具有 `role="menu"`，选项具有 `role="menuitem"`（单选菜单的选项使用
`role="menuitemradio"`，并以 `aria-checked` 标识当前项），分组名称可被辅助技术
识别；触发控件带有 `aria-haspopup="menu"` 与同步的 `aria-expanded`。

#### Scenario: 键盘操作
- **WHEN** 焦点在周期按钮上依次按 Enter、↓、Enter
- **THEN** 菜单打开，焦点移到当前选中项的下一项，该项被选中且菜单关闭

#### Scenario: Escape 关闭
- **WHEN** 菜单打开时按 Escape
- **THEN** 菜单关闭，触发控件的 `aria-expanded` 变为 `false`，焦点回到触发控件

#### Scenario: 点击外部关闭
- **WHEN** 菜单打开时点击菜单与触发控件之外的位置
- **THEN** 菜单关闭

#### Scenario: 下方空间不足
- **WHEN** 触发控件下方剩余空间小于菜单高度
- **THEN** 菜单在触发控件上方展开

### Requirement: 周期菜单
顶栏的周期按钮 SHALL 显示当前周期的短标签（如 `1h`、`1D`）。激活后打开周期菜单，
按 Minutes、Hours、Days 三组列出全部 16 个周期（1、3、5、15、30、45 分钟；
1、2、3、4 小时；1 天、1 周、1 月、3 月、6 月、12 月）；选项为单选类型
（`role="menuitemradio"`），当前周期对应项带有 `aria-checked="true"`。选择后
SHALL 关闭菜单、更新按钮标签，并按"数据来源"与"默认视野与范围标签"需求更新
图表。

周期受 `interval` 属性控制时以属性值为准，并通过 `onIntervalChange` 通知变更；
未受控时以 `defaultInterval`（默认 `1h`）为初值并在组件内部维护。

#### Scenario: 打开周期菜单
- **WHEN** 激活周期按钮
- **THEN** 菜单出现 16 个 `menuitemradio`，分为名称为 Minutes、Hours、Days 的三组，当前周期对应项带有 `aria-checked="true"`

#### Scenario: 选择周期
- **WHEN** 在周期菜单中选择 `30 minutes`
- **THEN** 菜单关闭，周期按钮显示 `30m`

#### Scenario: 受控周期
- **WHEN** 传入 `interval="1h"` 与 `onIntervalChange`，并在菜单中选择 `5 minutes`
- **THEN** `onIntervalChange` 以 `5m` 被调用，在属性更新前周期按钮仍显示 `1h`

### Requirement: 默认视野与范围标签
默认视野 SHALL 为数据末尾的 650 根 K 线（数据不足 650 根时为全部数据，受最小 K
线宽度限制时可见更少），最右一根 K 线右侧保留一段空白。首次显示以及 `data`
变化时 SHALL 使用默认视野。周期变化时 SHALL 保持切换前的可见时间范围：新序列
覆盖该时间范围时显示同样的时间段，覆盖不足时显示新序列的默认视野。

底栏的范围标签 SHALL 按下表切换周期与可见范围。图表自管数据时：周期切换为表中
对应值，可见范围设为截至最后一根 K 线的对应时长，且选中的标签高亮，直到用户
平移、缩放或再次切换周期。受控周期时：仅请求切换周期，不改变高亮。

| 标签 | 周期   | 时长   |
| ---- | ------ | ------ |
| 5y   | 1 周   | 5 年   |
| 1y   | 1 周   | 1 年   |
| 6m   | 2 小时 | 6 个月 |
| 3m   | 1 小时 | 3 个月 |
| 1m   | 30 分钟 | 1 个月 |
| 5d   | 5 分钟 | 5 天   |
| 1d   | 1 分钟 | 1 天   |

#### Scenario: 默认视野
- **WHEN** 传入 1000 根 K 线
- **THEN** 可见范围为末尾 650 根，而不是全部 1000 根

#### Scenario: 周期切换保持时间范围
- **WHEN** 在 `1h` 周期下平移到某一时间段后切换到 `15m`
- **THEN** 可见时间段的起止与切换前一致（容差为一个 `15m` 周期）

#### Scenario: 新序列覆盖不足
- **WHEN** 在 `1D` 周期下平移到一年前的数据后切换到 `1h`
- **THEN** 图表显示 `1h` 序列的默认视野

#### Scenario: 范围标签
- **WHEN** 激活底栏的 `1d` 标签
- **THEN** 周期变为 `1m`，可见范围为最后一根 K 线之前的一天，`1d` 标签高亮

#### Scenario: 范围标签取消高亮
- **WHEN** 选中 `1d` 标签后通过周期菜单切换周期
- **THEN** `1d` 标签不再高亮

### Requirement: 图例
绘图区左上角 SHALL 显示图例。标题行依次为：品种首字母的圆形标识、品种名称、
周期、交易所或数据来源名称；其右侧同一行显示 O、H、L、C 四个价格以及相对前
一根 K 线收盘价的涨跌额与涨跌幅；第二行显示成交量。数值 SHALL 跟随十字光标
所指的 K 线，指针不在绘图区时显示最后一根 K 线；四个价格、涨跌与成交量 SHALL
按该 K 线的涨跌使用上涨色或下跌色，成交量使用紧凑格式（K、M、B）。标题行中的
周期 SHALL 与顶栏周期按钮显示一致，激活后打开同一周期菜单。品种代码、名称与
来源分别取自 `symbol`（默认 `DEMO`）、`symbolDescription`（默认 `Demo`）与
`exchange`（默认 `Synthetic`）。

#### Scenario: 默认显示最后一根
- **WHEN** 传入三根 K 线渲染
- **THEN** 图例的 O、H、L、C 为第三根 K 线的数值，成交量为第三根的成交量，涨跌相对第二根的收盘价

#### Scenario: 跟随十字光标
- **WHEN** 指针移到第二根 K 线上
- **THEN** 图例改为显示第二根 K 线的数值，涨跌相对第一根的收盘价

#### Scenario: 数值着色
- **WHEN** 所指 K 线的收盘价不低于开盘价
- **THEN** 图例的价格、涨跌与成交量数值使用上涨色，否则使用下跌色

#### Scenario: 图例周期联动
- **WHEN** 在顶栏把周期切换为 `5m`
- **THEN** 图例标题行的周期显示为 `5m`

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下依次排列：光标、趋势线、斐波那契
回调、形态、预测与测量、几何形状、标注、图标；测量、放大；磁吸、保持绘图
模式、锁定全部绘图、隐藏全部绘图；删除全部绘图；对象树固定在底部。同组按钮
连续排列，组间以分隔线分隔。绘图区左边缘 SHALL 有一个收起按钮，激活后隐藏
工具栏，绘图区向左扩展；收起状态下该按钮变为展开按钮。

#### Scenario: 工具栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 左侧工具栏按上述顺序出现 16 个按钮，全部为不可用

#### Scenario: 收起与展开
- **WHEN** 激活收起按钮
- **THEN** 左侧工具栏不再渲染；再次激活后工具栏恢复

### Requirement: 底栏
绘图区下方 SHALL 有高 38px 的底栏，顶部有 1px 分隔线。左侧自左向右为范围标签
`5y`、`1y`、`6m`、`3m`、`1m`、`5d`、`1d`，随后为跳转按钮；右侧靠右依次为：时区
（显示 `UTC`）、交易时段（显示 `Regular`）、分隔线、百分比（`%`）、对数
（`log`）、自动缩放（`auto`）。范围标签的悬停提示 SHALL 说明时长与对应周期
（如 `1 day in 1 minute intervals`）。

#### Scenario: 底栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 底栏按上述顺序出现 7 个范围标签、跳转、时区、交易时段、百分比、对数与自动缩放按钮，时区显示 `UTC`，交易时段显示 `Regular`

#### Scenario: 范围标签提示
- **WHEN** 查看底栏 `1d` 标签
- **THEN** 其悬停提示为 `1 day in 1 minute intervals`

### Requirement: 全屏
顶栏的全屏按钮 SHALL 让图表根元素进入或退出全屏；进入后按钮提示变为
`Exit full screen`，并跟随系统的全屏状态变化（如按 Escape 退出后按钮恢复）。
运行环境不支持全屏时，该按钮 SHALL 不可用。

#### Scenario: 进入与退出全屏
- **WHEN** 激活全屏按钮
- **THEN** 根元素被请求进入全屏，按钮提示变为 `Exit full screen`；再次激活则退出全屏

#### Scenario: 跟随系统全屏状态
- **WHEN** 图表处于全屏时按下 Escape
- **THEN** 按钮提示恢复为 `Enter full screen`

#### Scenario: 环境不支持全屏
- **WHEN** 在不支持 Fullscreen API 的环境渲染
- **THEN** 全屏按钮带有 `aria-disabled="true"`
