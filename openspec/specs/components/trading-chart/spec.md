# components/trading-chart Specification

## Purpose
定义图表内核组件 `TradingChart` 的可观察行为：以 Canvas 2D 渲染蜡烛图与
成交量叠加，提供价格/时间坐标轴、十字光标、平移缩放交互与容器尺寸自适应，
并内置合成演示数据，使组件在无外部数据时也能完整展示。它是后续 UI 外壳、
指标与画线能力的渲染基座。

## Requirements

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

### Requirement: 蜡烛序列渲染
默认 `candles` 样式下组件 SHALL 在主窗格内为每根可见 K 线绘制一支蜡烛，实体连接开盘价与收盘价，影线连接最高价与最低价。收盘价不低于开盘价时使用上涨色，否则使用下跌色。宽度自适应并在空间允许时保留间隙。

#### Scenario: 上涨与下跌蜡烛着色
- **WHEN** 传入先涨后跌两根 K 线
- **THEN** 两支蜡烛按时间顺序分别以上涨色与下跌色绘制

#### Scenario: 蜡烛宽度自适应
- **WHEN** 可见 K 线数量增多
- **THEN** 单根蜡烛宽度减小且所有可见蜡烛都能画出

### Requirement: 成交量叠加
全部样式 SHALL 在主窗格底部按同一时间轴先绘制半透明成交量柱，再绘制价格序列。柱色跟随显示的开收涨跌，成交量数值保持原始值。可见最大成交量柱高度占主窗格高度的固定比例，普通蜡烛保持不透明。

#### Scenario: 成交量柱着色
- **WHEN** 渲染一根上涨 K 线与其成交量
- **THEN** 该时间位置的成交量柱以半透明上涨色绘制

#### Scenario: 绘制层级
- **WHEN** 渲染带成交量的普通蜡烛或切换为折线
- **THEN** 全部成交量柱先于价格序列绘制，与价格时间位置一致

### Requirement: 价格轴

组件 SHALL 默认在主窗格右侧绘制单个常规自动价格轴，允许移到左侧再移回。按当前纵向范围和模式选择整齐、互不重叠的刻度。最新显示收盘价在轴内时 SHALL 有高亮标签和贯穿主窗格的虚线，超出时隐藏两者。倒置使高价在下、低价在上，再次倒置恢复。轴侧和方向变化 SHALL 保留时间窗口和价格范围，成交量仍从底部向上绘制。

#### Scenario: 自适应刻度

- **WHEN** 常规可见价格范围为 0 到 100
- **THEN** 价格轴使用能整除该范围的整齐步长（如 10 或 25），标签不重叠

#### Scenario: 最新价标签

- **WHEN** 传入若干根 K 线，最新价在默认视野内
- **THEN** 价格轴上出现以最新收盘价为文本的高亮标签，主窗格中出现对应虚线

#### Scenario: 左轴与倒置

- **WHEN** 将轴移至左侧并倒置，指向同一根 K 线的收盘位置
- **THEN** 价格刻度、最新价和光标价格标签只在左侧，较高价格的位置更低，光标时间与图例仍指向该根 K 线

### Requirement: 时间轴
组件 SHALL 在主窗格下方绘制时间轴，刻度标签格式随可见时间范围自适应，并使用当前图表显示时区的本地日历字段：日内范围显示时分，跨日范围显示日期，跨月范围突出月份。周期桶和 K 线时间戳仍为 UTC，不得因显示时区移动锚点。

#### Scenario: 日内格式
- **WHEN** 可见范围不超过一天
- **THEN** 时间轴标签使用"时:分"格式

#### Scenario: 跨月格式
- **WHEN** 可见范围跨越多个月份
- **THEN** 时间轴出现月份名称标签

#### Scenario: 时区日界
- **WHEN** 显示时区变更使一根 K 线落入另一个本地日期
- **THEN** 日期和月份刻度按新的本地日历更新，K 线位置和 UTC 时间戳不变

### Requirement: 十字光标
指针在主窗格内移动时，组件 SHALL 显示十字光标：竖线吸附到最近 K 线的中心，
横线跟随指针纵向位置，并在价格轴与时间轴上分别显示指针处价格与该 K 线在当前显示时区中的时间标签；指针离开图表后十字光标及其轴标签 SHALL 隐藏。切换显示时区不得改变吸附的 K 线或价格读数。

#### Scenario: 悬停显示
- **WHEN** 指针移入主窗格并移动
- **THEN** 出现十字光标线，且价格轴与时间轴各出现一个跟随的标签

#### Scenario: 离开隐藏
- **WHEN** 指针移出图表区域
- **THEN** 十字光标线与两个轴标签全部隐藏

#### Scenario: 时区变化后的光标时间
- **WHEN** 保持指针所指 K 线不变并将显示时区从 UTC 切至 Exchange
- **THEN** 时间标签改为该交易所时区的当地时间，价格及 K 线索引不变

### Requirement: 平移与缩放
组件 SHALL 支持在主窗格内水平拖拽平移可见范围，滚轮以指针位置为中心缩放可见 K 线数量，双击恢复默认时间视野；Zoom in 工具 SHALL 通过拖拽选区放大主窗格的时间和价格范围。用户平移或缩放时间窗口后，底栏当前高亮的范围标签 SHALL 取消高亮。价格轴上的操作 SHALL 保留时间窗口、周期和范围高亮。光标选择模式中的空白处拖拽 SHALL 平移图表；活动绘图工具的点击与拖动 SHALL 优先执行相应工具，不得误触发平移。

#### Scenario: 拖拽平移
- **WHEN** 在选择模式按住并向左拖动主窗格空白处
- **THEN** 可见范围向更晚的 K 线移动

#### Scenario: 滚轮缩放
- **WHEN** 在主窗格上滚动滚轮
- **THEN** 可见 K 线数量减少或增多，缩放以指针位置为锚点

#### Scenario: 双击复位
- **WHEN** 先平移或缩放，再双击主窗格空白处
- **THEN** 视野复位为默认时间视野（数据末尾约 650 根 K 线）

#### Scenario: 交互取消范围高亮
- **WHEN** 选中范围标签后拖拽或滚轮缩放主窗格空白处
- **THEN** 该范围标签不再高亮

#### Scenario: 绘图拖动不平移图表
- **WHEN** 在绘图工具模式中拖动创建矩形
- **THEN** 添加矩形且横向时间视野不变

#### Scenario: 放大选中区域
- **WHEN** 激活 Zoom in 并在价格绘图区拖动宽、高均至少为 8 CSS 像素的矩形后释放
- **THEN** 可见时间范围与价格范围适配所选区域，当前价格轴模式、轴侧和倒置状态保持不变，范围标签取消高亮，且不创建绘图或历史项

### Requirement: Zoom in 区域选择模式
Zoom in 工具 SHALL 在价格绘图区显示随鼠标或单指拖动更新的矩形预览。有效放大后该工具 SHALL 保持激活，允许连续选择区域；点击或宽、高任一小于 8 CSS 像素的拖动 SHALL 不改变视野。预览不属于绘图对象，且不进入撤销/重做历史或布局。

#### Scenario: 激活并重复放大
- **WHEN** 用户选择 Zoom in 并完成一次有效区域放大
- **THEN** 按钮保持激活，之后仍可拖动选择另一个放大区域

#### Scenario: 取消区域选择
- **WHEN** 有未释放的区域预览时按 Escape，或在 Zoom in 模式选择其他工具
- **THEN** 预览消失，未完成区域不改变视野，Escape 恢复 Cursor

#### Scenario: 触摸缩放冲突
- **WHEN** 单指在 Zoom in 模式拖动预览后开始双指手势
- **THEN** 未释放的区域选择取消，双指手势继续执行常规图表缩放

### Requirement: 数据来源

组件 SHALL 按以下优先级选择唯一来源。传入 `data`（按时间升序的 K 线数组，含空数组）时渲染该数据，`data` 变化时回到默认视野，忽略 `datafeed`。仅提供 `datafeed` 时使用该行情源。两者均未提供时使用内置合成演示数据，按当前周期确定性生成蜡烛序列，每个周期对应一个固定序列，不发起任何网络请求。

周期类控件（顶栏与图例的周期入口、底栏的范围标签）仅在以下任一情况可用：未传入 `data`（图表自管数据），或同时传入受控的 `interval` 与 `onIntervalChange`（由使用者提供与周期匹配的数据）。其余情况这些控件 SHALL 为不可用。

#### Scenario: 外部数据

- **WHEN** 传入包含三根 K 线的 `data`
- **THEN** 图表恰好渲染这三根蜡烛

#### Scenario: 外部数据更新

- **WHEN** `data` 属性变为另一个数组
- **THEN** 图表渲染新数组并以默认视野显示

#### Scenario: 内置演示数据

- **WHEN** 不带 `data` 和 `datafeed` 渲染
- **THEN** 图表渲染出当前周期对应的非空合成蜡烛序列，且全程无网络请求

#### Scenario: 内置数据随周期变化

- **WHEN** 不带 `data` 和 `datafeed` 渲染，并把周期从 `1h` 切换为 `5m`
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
组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种搜索、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL 带悬停提示，其文字与 `aria-label` 一致。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示当前品种代码

#### Scenario: 可用对话框入口
- **WHEN** 渲染 `TradingChart` 且提供行情源、未传入静态 `data`
- **THEN** Compare、品种搜索、指标和设置入口可用，其余尚未实现的顶栏工具保持禁用

#### Scenario: Indicator templates 入口受存储能力控制
- **WHEN** 渲染图表且模板存储可用，或存储显式禁用/不可用
- **THEN** Indicator templates 按钮分别可用或不可用，并通过提示说明不可用原因；此状态不依赖行情源

### Requirement: 后续阶段才可用的控件
Patterns、Prediction and measurement tools SHALL 保持不可用。Icons SHALL 可用并提供 Star、Flag、Circle、Arrow 标记菜单。Annotation tools SHALL 可用并提供 Text 注释工具。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用；Zoom in SHALL 在价格绘图区可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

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
- **WHEN** 点击 Patterns、Prediction and measurement tools
- **THEN** 图表状态不变，控件带不可用提示

#### Scenario: 布局存储不可用
- **WHEN** 图表没有可用的布局存储适配器
- **THEN** Save chart layout 与 Chart layouts 不可用并说明原因

#### Scenario: 指标选择器空状态
- **WHEN** 搜索没有匹配的已注册指标定义
- **THEN** 显示无可用指标的提示，不添加指标且图表保持不变

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

#### Scenario: 清除控件空状态
- **WHEN** 图表没有任何绘图对象
- **THEN** 清除全部绘图按钮不可用；光标、绘图、磁吸、锁定、隐藏及对象树按钮可用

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

绘图区左上角 SHALL 显示图例。标题行依次为：品种首字母的圆形标识、品种名称、周期、交易所或数据来源名称；其右侧同一行显示 O、H、L、C 四个价格以及相对前一根 K 线收盘价的涨跌额与涨跌幅；第二行显示成交量。数值 SHALL 跟随十字光标所指的 K 线，指针不在绘图区时显示最后一根 K 线；四个价格、涨跌与成交量 SHALL 按该 K 线的涨跌使用上涨色或下跌色，成交量使用紧凑格式（K、M、B）。标题行中的周期 SHALL 与顶栏周期按钮显示一致，激活后打开同一周期菜单。品种代码、名称与来源分别取自 `symbol`（默认 `DEMO`）、`symbolDescription`（默认 `Demo`）与 `exchange`（默认 `Synthetic`）。显式行情源生效时，未指定的名称与来源 SHALL 改用当前解析结果中的 `description` 和 `exchange`，解析完成前不展示旧品种或虚构的名称和来源。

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

#### Scenario: 元数据逐项覆盖

- **WHEN** 行情源解析 `X` 得到名称 `Example`、交易所 `EX`，仅显式指定 `exchange="Local"`
- **THEN** 顶栏与可访问名称仍使用 `X`，图例显示 `Example` 和 `Local`

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线和射线类型菜单，几何形状入口打开矩形类型菜单。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

#### Scenario: 工具栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 左侧工具栏的工具按原有顺序出现，对象树可用，其余未纳入首批的绘图工具不可用

#### Scenario: 收起与展开
- **WHEN** 激活收起按钮后再次激活展开按钮
- **THEN** 工具栏先不再渲染，再次激活后恢复

#### Scenario: 打开对象树
- **WHEN** 激活对象树
- **THEN** 打开对象树对话框；无对象时显示空状态

#### Scenario: 选择绘图类型
- **WHEN** 激活趋势线入口并选择 Ray
- **THEN** 菜单关闭，Ray 模式成为活动工具并显示激活状态

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

### Requirement: 底栏
绘图区下方 SHALL 有高 38px 的底栏，顶部有 1px 分隔线。左侧依次为范围标签 `5y`、`1y`、`6m`、`3m`、`1m`、`5d`、`1d` 和可用的日期跳转按钮；右侧依次显示当前时区、Session 模式、分隔线、百分比、对数和自动缩放。Timezone SHALL 打开可搜索的时区选择器；Session SHALL 打开 Regular/Extended 单选菜单。当前选择以文字和无障碍状态呈现。

#### Scenario: 底栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 底栏按现有顺序显示 7 个范围标签、跳转、当前时区、Regular/Extended 或 All hours、`%`、`log` 与 `auto`

#### Scenario: 日期跳转入口
- **WHEN** 激活日期跳转按钮
- **THEN** 打开日期与时间输入对话框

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

### Requirement: 样式菜单和受控选择
顶栏样式按钮 SHALL 显示当前图标与可访问名称，使用统一键盘菜单和单选语义，依次提供 `bars`、`candles`、`hollowCandles`、`hlcBars`、`line`、`lineWithMarkers`、`stepLine`、`area`、`hlcArea`、`baseline`、`columns`、`highLow`、`heikinAshi`。导出对应联合类型 `ChartStyle`。`chartStyle` 优先于仅初始化使用的 `defaultChartStyle`。选择后关闭菜单并调用可选的 `onChartStyleChange`，受控时等待属性更新。

#### Scenario: 默认和外部数据
- **WHEN** 使用外部数据打开样式菜单且未指定样式
- **THEN** 13 项中只有普通蜡烛选中，焦点位于该项

#### Scenario: 键盘切换
- **WHEN** 初始样式为 `line`，打开菜单后按向下键和回车
- **THEN** 切换到 `lineWithMarkers`，按钮和绘图区名称反映新样式，焦点回到按钮

#### Scenario: 受控模式
- **WHEN** `chartStyle` 为 `bars` 时选择 `area`
- **THEN** 回调收到 `area` 一次，属性更新前仍展示 `bars`

### Requirement: 单根价格图形
组件 SHALL 支持 OHLC 棒（高低竖线、开左收右）、HLC 棒（省略左开）、空心蜡烛、高低价区间和收盘价柱。空心蜡烛收盘不低于开盘时空心，否则实心，颜色比较本收和前收，首根与开盘比较。高低价图用区间矩形并在空间足够时标注两端价格。价格柱从绘图区底部延伸至收盘，按与前收比较的方向着色，首根以开盘为参照。

#### Scenario: 跳空低开后上涨
- **WHEN** 前收 20，本期开 15、高 19、低 14、收 18
- **THEN** 空心蜡烛为下跌色空心，价格柱为下跌色，高低价区间从 14 到 19，HLC 无开盘横杠而 OHLC 有

### Requirement: 连续价格序列
组件 SHALL 用收盘价绘制折线、带逐点标记的折线、先水平后垂直的阶梯线、向底部渐隐的面积图、以可见价格中点为分界的双色基线图。HLC 面积图 SHALL 分别连接高、低、收并填充高收及收低之间区域。仅使用收盘的样式按可见收盘价定标，其余按显示高低定标。所有样式均限制在绘图区。

#### Scenario: 跨越基线
- **WHEN** 两个相邻收盘价分别为 10 和 20 且可见分界为 15
- **THEN** 线段交点两侧及其到基线的填充分别呈现对应颜色

#### Scenario: 单根和空数组
- **WHEN** 连续图只收到一根数据或空数组
- **THEN** 单根标出收盘位置，空数组清空序列，不出现无效坐标

### Requirement: 平均 K 线和状态联动
平均 K 线 SHALL 以原始四价均值为收盘，首开为原始开收均值，后续开盘为上一根平均 K 线的开收均值。取原高与新开收最大值为高、原低与新开收最小值为低。计算从完整序列首根开始，保留原时间和成交量。图例、涨跌、最新价、光标与价格轴 SHALL 使用同一显示序列。样式变更保留周期、范围高亮和时间窗口，主题或周期变更保留样式。

#### Scenario: 平均 K 线可复现
- **WHEN** 原始 OHLC 依次为 (10,16,8,14)、(15,18,13,16)，选择平均 K 线后平移
- **THEN** 第二根始终为 (12,18,12,15.5)，涨跌额为 +3.5，切回普通蜡烛后恢复原始数值

#### Scenario: 保留范围
- **WHEN** 激活 1d 并切换样式再切换主题
- **THEN** 1m 周期、时间窗口与 1d 高亮不变，新样式应用对应主题

### Requirement: 价格模式与读数

四种模式 SHALL 互斥。常规按价格线性定位，对数按等比等距定位，二者标注价格。百分比和指数化到 100 以首根可见显示收盘价为基准，分别显示相对涨跌百分比和价格比值的 100 倍，窗口移动后更新基准。全部样式的刻度、最新价、光标轴标签和图形位置 SHALL 使用同一模式，图例保留显示序列的原单位。基准非正时两种相对模式不可用，可见定标价格含非正值时对数不可用。当前模式失效时 SHALL 恢复常规自动轴。

#### Scenario: 相对读数

- **WHEN** 首根可见收盘为 80，最新收盘为 100，光标横线经过最新收盘
- **THEN** 百分比模式两处轴标签均为 25%，指数化模式均为 125，图例收盘始终为 100

#### Scenario: 对数间距

- **WHEN** 对数轴显示 10、100、1000 三个价格
- **THEN** 100 位于另两个价格的纵向中点，光标在此读出 100

#### Scenario: 数据边界

- **WHEN** 对数模式下数据变为收盘全为零的折线
- **THEN** 恢复常规自动轴，三种特殊模式不可选，零价居中，清空数据后无价格标签或无效坐标

### Requirement: 纵向自动适配与手动缩放

自动轴 SHALL 随可见窗口按当前样式的收盘或高低范围适配。关闭自动后冻结价格范围，时间平移与缩放保留该范围。价格轴主键纵拖 SHALL 进入手动状态，围绕当前轴中点上拖缩小跨度、下拖扩大跨度。释放或取消后停止缩放。开启自动、双击价格轴或改变模式、数据、周期、样式 SHALL 重新自动适配。主题切换保留轴状态。

#### Scenario: 冻结与重新适配

- **WHEN** 关闭自动并平移到更高价的时间段
- **THEN** 常规刻度范围保持不变，重新开启自动后新价格范围完整可见

#### Scenario: 轴上拖动与复位

- **WHEN** 选中 1d，倒置左侧对数轴后上拖该轴再双击
- **THEN** 上拖时跨度缩小且自动关闭，双击恢复自动，始终保持左侧、倒置、对数、时间窗口和 1d 高亮

### Requirement: 价格轴菜单与底栏联动

仅在当前价格轴区域右键时 SHALL 替换浏览器菜单，在指针旁视口内打开 `menu`，聚焦轴入口按 Shift+F10 也能打开。菜单依次提供自动、倒置两个复选项，常规、百分比、指数化到 100、对数四个单选项，以及移至另一侧的命令。使用 `menuitemcheckbox`、`menuitemradio` 和 `aria-checked`，打开时聚焦当前模式，沿用下拉菜单的键盘、互斥和关闭行为。底栏 `%`、`log` SHALL 切换对应模式，再按回常规，`auto` 独立切换自动。按钮 `aria-pressed` 与菜单同步，使用外部数据时也可操作。

#### Scenario: 两个入口同步

- **WHEN** 传入正价外部数据，按 `%` 再按 `log` 并右键价格轴
- **THEN** 仅对数模式选中，自动勾选，切到指数化后 `%` 与 `log` 均未按下

#### Scenario: 键盘返回与命中

- **WHEN** 价格轴移至左侧，在轴入口按 Shift+F10 再按 Escape
- **THEN** 菜单关闭且焦点回到轴入口，右键原右轴位置不会触发价格轴菜单

### Requirement: 行情源与品种契约

包根 SHALL 公开 `Datafeed`、`DatafeedConfiguration`、`SymbolSearchResult`、`SymbolInfo`、`HistoryRequest`、`HistoryResult`，`TradingChartProps.datafeed` 可选。`onReady()` 异步声明 `baseInterval: '1m'`。`searchSymbols(query)` 异步返回含唯一 `symbol`、`description`、`exchange`、`type` 的候选数组，无匹配返回空数组。`resolveSymbol(symbol)` 异步返回上述字段及 `timezone`、`session`、`priceScale` 和 `minMove`；`timezone` SHALL 为有效 IANA 标识，`session` SHALL 为 `24x7` 或一个以上以分号分隔的 `HHmm-HHmm[:days]` 时段，`days` 使用 1=周日到 7=周六。未知 timezone 或不可解析 session 不得拒绝品种解析：时区回退 UTC，非法 session 禁用过滤并显示 All hours；未知代码仍拒绝解析。组件 SHALL 在客户端就绪后以 `symbol`（默认 `DEMO`）直接解析，后续读写行情使用该结果。搜索入口保持禁用。

#### Scenario: 初始化与直接解析

- **WHEN** 仅提供行情源，服务端渲染后客户端挂载
- **THEN** 服务端不调用行情源，客户端等待就绪再解析 `DEMO`，不自动搜索，解析成功前不读取历史或订阅

#### Scenario: 解析失败

- **WHEN** 就绪或解析请求失败
- **THEN** 图表显示空序列，不请求历史、不订阅、不回退演示行情

#### Scenario: session 元数据回退
- **WHEN** 品种返回未知 timezone 或无法解析的 session 字符串
- **THEN** 品种仍可显示；时区回退 UTC，Session 过滤禁用且所有源分钟保留

### Requirement: 一分钟历史窗口

`getBars(info, request)` SHALL 异步返回 `{ bars, noData }`。`from`、`to` 与 `Bar.time` 使用 UTC 毫秒。历史包含 `[from,to)` 内全部已有分钟，不足正整数 `countBack` 时向前补足或取尽，`noData` 表示没有更早历史。结果按开盘时间严格递增，整分钟对齐，OHLCV 有限。组件 SHALL 从当前分钟的下一分钟边界向前分页，按目标周期填充默认视野，至多取到历史起点。左移或缩小视图触及最早记录时增量前取，同一窗口去重，前插保留原有时间锚点。

#### Scenario: 窗口和数量

- **WHEN** 请求 `[10:00,10:03)`、`countBack=4`，每分钟均有记录
- **THEN** 返回 09:59 至 10:02 四根，排除 10:03，若改为 `countBack=2` 则返回 10:00 至 10:02 三根

#### Scenario: 分页终点

- **WHEN** 连续触及左边界，前页尚未返回，随后返回带 `noData=true` 的非空末页
- **THEN** 仅发起一次以原最早分钟为排他上界的请求，合入末页后停止前取，不覆盖实时尾部

#### Scenario: 异常和空历史

- **WHEN** 历史拒绝、返回乱序、重复、越过排他上界、无效分钟或空页
- **THEN** 不合入该页、不循环重试，保留已显示的合法数据，首屏无数据时保持空图并可继续接收有效推送

### Requirement: 分钟汇总与日历边界

行情源模式 SHALL 将同一份一分钟数据按现有 16 种 `Interval` 汇总。日内周期从 UTC 午夜按周期长度划分，日从午夜开始，周从周一开始，1、3、6、12 月从当年一月起按自然月分组。Regular/Extended 选择 SHALL 在分钟汇总前应用：Regular 只保留 Exchange timezone 下匹配 session 的分钟，Extended 保留 feed 提供的全部分钟。各桶左闭右开，以桶起点标时，取最早开盘、最高、最低、最后收盘与成交量之和。只汇总已有分钟，不补空桶，分页落在同一桶的记录 SHALL 合并为一根；session 筛选不得改变 UTC 桶边界，缺少有效 session 时保留全部分钟。

#### Scenario: 跨页和跳空

- **WHEN** `5m` 下两页分别包含 10:01 的 `(10,13,9,12,4)` 与 10:04 的 `(12,15,11,14,6)`，下一条在 10:10
- **THEN** 10:00 桶为 `(10,15,9,14,10)`，其后只有 10:10 桶

#### Scenario: 跨月和跨年

- **WHEN** 汇总 2023 年最后一分钟与 2024 年第一分钟
- **THEN** 周线分别起于 12 月 25 日和 1 月 1 日，季度线分别起于 10 月 1 日和 1 月 1 日，年线分别起于两年元旦

#### Scenario: Regular 分钟过滤后汇总
- **WHEN** Exchange timezone 下有效 session 为 `0930-1600:23456`，并将图表设为 Regular
- **THEN** 仅 09:30 至 15:59 的有效分钟参与 UTC 分桶，盘前盘后分钟不改变桶的 OHLCV

### Requirement: 显示时区选择
图表 SHALL 提供 UTC、Exchange 和运行环境支持的 IANA 时区选择。行情源模式默认选择 Exchange 的 `SymbolInfo.timezone`；静态或内置数据默认 UTC。选择器可搜索，并列出有效 IANA 时区。Timezone 设置属于图表实例；选择 Exchange 随 symbol 元数据变化，显式 IANA/UTC 选择在 symbol 切换后保留。时区变化只重绘时间刻度和时间标签，不请求行情或改变底层时间戳、周期汇总、价格/指标/绘图锚点及 Go To 的 UTC 解释。

#### Scenario: Exchange 默认时区
- **WHEN** 行情源解析到 `America/New_York` 且用户没有显式时区选择
- **THEN** 时间轴和光标时间按该区显示；图例品种元数据保持不变

#### Scenario: IANA 选择和搜索
- **WHEN** 在时区选择器搜索并选择 `Asia/Tokyo`
- **THEN** 按东京当地时间更新轴标签，设置留在当前图表实例

#### Scenario: UTC 与 Go To
- **WHEN** 显示时区切换至 `Europe/London` 并打开 Go To
- **THEN** 时间轴按伦敦时区显示，Go To 仍以 UTC 输入和定位

#### Scenario: 夏令时歧义
- **WHEN** 选中具有重复本地时刻的 DST 日期
- **THEN** 时间轴标签附带时区缩写或偏移，使两个不同 UTC 时刻可区分

### Requirement: Regular 与 Extended 时段
行情源具有有效非 `24x7` session 时 SHALL 默认使用 Regular 模式，并允许切换 Extended。Regular 排除 session 之外的分钟；Extended 使用 datafeed 实际返回的全部分钟，不合成缺失行情。session 日历始终使用 `SymbolInfo.timezone`，与显示时区独立。时段切换本地重新过滤和汇总，不重新请求或重新订阅；当前周期视野尽可能保持原 UTC 范围，指标据过滤后的聚合数据重算。静态数据、`24x7` 或不可解析 session 显示 All hours，不启用过滤。

#### Scenario: Regular 默认与盘前盘后
- **WHEN** 行情源提供有效常规时段并返回常规及盘前分钟
- **THEN** 默认 Regular 只显示并汇总常规 session 分钟

#### Scenario: Extended 显示所有可用分钟
- **WHEN** 在有效 session 品种上选择 Extended
- **THEN** regular、盘前和盘后 feed 分钟都可见；不生成 feed 未提供的分钟

#### Scenario: 时区独立于交易日历
- **WHEN** 选择 `Asia/Tokyo` 显示，同时品种 Exchange timezone 为 `America/New_York`
- **THEN** 时间标签使用东京时区而 Regular 过滤仍按纽约 session

#### Scenario: 24x7 与静态数据
- **WHEN** 使用 `session="24x7"` 或静态 `data`
- **THEN** Session 显示 All hours 且不可用，数据不被过滤

### Requirement: 实时快照和订阅归属

`subscribeBars(info, onBar, subscriberId)` SHALL 按唯一字符串标识投递完整一分钟快照。相同最新分钟替换整根，更晚分钟追加，旧分钟和非法快照忽略。历史与推送交错时同分钟以实时值为准。组件 SHALL 在行情源、品种、实际周期变化、改用其他来源或卸载时使旧请求和回调失效，对每个已建立订阅以原标识调用一次 `unsubscribeBars(subscriberId)`。共享行情源的各图独立退订。

#### Scenario: 同分钟修订

- **WHEN** 上述 10:04 分钟在仍为最新时被更新为 `(12,13,11,12,2)`，随后推送 10:03 和 10:05
- **THEN** 10:00 桶变成 `(10,13,9,12,6)`，10:03 被忽略，10:05 另起一桶

#### Scenario: 切换竞态

- **WHEN** 快速从 A 切至 B 再切回 A，旧解析、历史、失败或推送最后到达
- **THEN** 只有最后一次 A 可以更新数据和元数据，旧解析不得建立新订阅，另一图的订阅不受影响

### Requirement: 行情更新与视图联动

行情源模式 SHALL 复用既有周期、范围标签、样式与价格轴行为。切换源或品种恢复默认视野和自动定标。历史前插和实时更新属于同一数据集，保留有效手动范围、样式和缩放，自动轴按新可见数据适配。追加时位于最新端的窗口跟随，浏览历史时保留时间位置。仅变更显示属性 SHALL 不重取历史或重订阅。

#### Scenario: 周期和范围

- **WHEN** 受控周期仍为 `1h` 时选择 `5m`
- **THEN** 仅通知回调，属性更新后才切换，按原可见时段请求历史，覆盖不足时使用默认视野

#### Scenario: 自管范围

- **WHEN** 非受控模式选择 `1d` 且历史足够
- **THEN** 显示末尾一天的一分钟数据并高亮该项，实时更新不会清除高亮

#### Scenario: 样式和轴

- **WHEN** 平均 K 线下手动定标后到达新快照
- **THEN** 以汇总序列重算平均 K 线，图例、价格轴和光标共用显示值，成交量使用汇总量，手动范围仍有效时保持不变

### Requirement: 离线合成行情源

包根 SHALL 导出 `createSyntheticDatafeed()`，返回实现全部六方法的独立行情源。它 SHALL 搜索及解析 DEMO、ACME 和 ALT；三个品种 SHALL 具有确定、互不相同的离线价格序列，且 DEMO 保持既有序列不变。历史 SHALL 有限、可分页且重叠窗口内的已结束分钟一致；实时快照 SHALL 按时钟更新当前分钟并跨分钟追加，全程不得访问网络。最后一个订阅取消后 SHALL 停止推送并释放计时器。

#### Scenario: 离线接入

- **WHEN** 显式传入工厂实例，使用可控时钟从同分钟推进至下一分钟，再卸载图表
- **THEN** 一分钟图先更新末根再增加一根，卸载后无计时器或网络请求

#### Scenario: 离线 Compare 品种可搜索与解析
- **WHEN** 使用 `createSyntheticDatafeed()` 搜索 ACME 或 ALT 并解析任一结果
- **THEN** 返回对应的 Synthetic 品种元数据和离线行情，不请求网络

#### Scenario: DEMO 序列保持兼容
- **WHEN** 使用 `createSyntheticDatafeed()` 读取 DEMO 的历史或实时快照
- **THEN** DEMO 保持原有确定性序列和分页行为

#### Scenario: 多品种订阅隔离
- **WHEN** 同一 synthetic Datafeed 同时订阅 DEMO 与 ACME，随后只取消 ACME
- **THEN** ACME 订阅停止且 DEMO 继续更新；取消 DEMO 后共享计时器停止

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

### Requirement: Compare 符号选择
Compare SHALL 使用当前 Datafeed 的符号搜索结果添加一个或多个唯一比较品种，并保持主品种不变。静态 `data` 模式或没有 Datafeed 时 Compare SHALL 不可用。未知或无法解析的比较品种不得使主图失效。

#### Scenario: 搜索并添加比较品种
- **WHEN** 用户在 Compare 搜索中选择有效品种
- **THEN** 该品种作为比较序列加入图表，主品种和主图数据保持不变

#### Scenario: 不添加重复品种
- **WHEN** 用户选择已在比较列表中的品种
- **THEN** 图表不增加第二条相同比较序列

#### Scenario: Datafeed 不可用
- **WHEN** 传入静态 `data` 或没有连接 Datafeed
- **THEN** Compare 控件显示不可用提示，不打开搜索且不发起网络请求

#### Scenario: 比较品种解析失败
- **WHEN** Datafeed 无法解析或读取比较品种
- **THEN** 主图保持可用，该比较项显示无数据状态并可被移除

### Requirement: 比较序列绘制与百分比定标
每个有效比较品种 SHALL 以独立颜色的折线叠加在主图时间轴上。比较值 SHALL 相对于该品种在当前可见范围内的首个有效收盘价归一化；添加首个比较品种时价格轴 SHALL 自动切换为百分比模式，移除比较品种后轴模式保持当前值。

#### Scenario: 比较走势归一化
- **WHEN** 比较品种在可见区间首个有效收盘为 100，后续收盘为 110
- **THEN** 百分比轴上的比较折线对应 +10%，且主图蜡烛仍使用主品种数据

#### Scenario: 多个比较品种
- **WHEN** 添加两个不同的比较品种
- **THEN** 两条折线共享主图时间轴且使用可区分的颜色，不创建独立窗格或价格轴

#### Scenario: 缺失时间点
- **WHEN** 比较品种在某个主图时间点没有行情
- **THEN** 该处显示折线缺口，不合成比较行情

#### Scenario: 切换价格轴模式
- **WHEN** 添加比较品种后用户选择其他可用价格轴模式
- **THEN** 主序列与比较折线继续使用当前轴模式绘制

### Requirement: 比较图例管理
图例 SHALL 为每个比较品种显示颜色标识、品种名称或代码及当前比较涨跌幅，并提供带无障碍名称的移除操作。比较数值 SHALL 跟随十字光标所指时间；指针离开主图后显示最新有效值。

#### Scenario: 比较值跟随十字光标
- **WHEN** 十字光标移到有主品种和比较品种行情的时间点
- **THEN** 比较图例显示该时间点相对可见区间基准的百分比变化

#### Scenario: 移除一条比较序列
- **WHEN** 用户移除一个比较品种
- **THEN** 只移除该品种的折线和图例项，主序列及其他比较品种保持不变

### Requirement: 比较品种生命周期与布局
比较品种 SHALL 随周期、session、行情源和主品种变化重新获取当前行情，并在移除、行情源切换或组件卸载时停止旧请求和订阅。主品种切换 SHALL 保留已配置的比较品种。保存布局 SHALL 保存比较品种代码；加载布局时 SHALL 使用当前 Datafeed 重新解析这些代码。缺少该字段的旧布局 SHALL 按空比较列表加载。

#### Scenario: 比较品种随周期更新
- **WHEN** 主图切换周期或 Regular/Extended 模式
- **THEN** 每个比较序列使用同一周期和 session 数据重新对齐，主图时间窗口保持不变

#### Scenario: 移除比较品种释放订阅
- **WHEN** 移除已开始订阅的比较品种
- **THEN** 该订阅只取消一次，不影响主品种和其他比较品种订阅

#### Scenario: 比较品种随布局恢复
- **WHEN** 保存后加载一个含比较品种的布局
- **THEN** 比较品种代码恢复并由当前 Datafeed 重新加载行情；布局不包含历史 K 线或 Datafeed 对象

#### Scenario: 读取旧布局
- **WHEN** 加载没有比较品种字段的旧布局
- **THEN** 图表正常加载且不添加比较序列

### Requirement: Measure 测量尺
Measure SHALL 在价格绘图区响应鼠标或触摸拖动，以起点和终点的 UTC 时间、原始价格显示一个半透明测量范围及连接线。测量标签 SHALL 显示有符号价格差、起点价格为正时的百分比变化、经过的主图 K 线间隔数和时间跨度；存在 `priceScale` 与 `minMove` 元数据时 SHALL 同时显示 tick 数。拖动释放后，测量 SHALL 保持在相同数据坐标上，直到下一次测量、选择其他工具或取消。单个图表至多显示一项测量；新测量替换旧项。

#### Scenario: 绘制测量并计算读数
- **WHEN** 用户从价格 100 的 K 线拖到价格 110 的第四根后释放
- **THEN** 图表显示测量范围及 +10.00、+10.00%、三根间隔和对应时间跨度；有品种最小价格变动元数据时同时显示 tick 数

#### Scenario: 测量固定于数据坐标
- **WHEN** 测量释放后平移、缩放图表或调整容器尺寸
- **THEN** 测量端点仍锚定原来的行情时间与价格

#### Scenario: 替换或取消测量
- **WHEN** 用户开始另一项测量、选择其他工具或按 Escape
- **THEN** 新测量替换旧项；选择其他工具或 Escape 清除测量，Escape 并恢复光标工具

#### Scenario: 测量不进入历史和布局
- **WHEN** 撤销、重做或保存布局
- **THEN** 临时测量不创建绘图历史项，也不写入布局

#### Scenario: 触摸测量与双指缩放
- **WHEN** 单指在 Measure 模式拖动后再开始双指手势
- **THEN** 单指可创建测量，双指手势取消尚未释放的测量并正常执行图表缩放

### Requirement: 图表设置
设置对话框 SHALL 有 `Symbol`、`Status line`、`Scales`、`Appearance` 四个标签页，支持方向键切换并正确标识当前页。Symbol 页 SHALL 显示当前品种元数据；Status line 页 SHALL 控制图例中的价格和成交量字段显隐；Scales 页 SHALL 反映并修改现有价格轴模式、自动、倒置和轴侧状态；Appearance 页 SHALL 选择 light 或 dark 主题。关闭后本图表内这些设置 SHALL 保留。

#### Scenario: 切换标签与更改状态行
- **WHEN** 在 Status line 关闭成交量，再切到另一个标签
- **THEN** 图例隐藏成交量行且设置保留

#### Scenario: 设置与工具栏同步
- **WHEN** 在 Scales 页选择倒置或在 Appearance 页选 dark
- **THEN** 价格轴菜单或底栏状态同步，图表按 dark 主题重绘且视野不变

### Requirement: 指标选择器与对象树空状态
指标选择器 SHALL 列出本次注册且计算有效的指标定义，支持搜索，选择后创建指标实例；无搜索匹配时显示空结果且不改变图表。对象树 SHALL 按创建顺序列出当前实例全部绘图对象，显示对象类型与锁定/隐藏状态，并支持选择、锁定/解锁、隐藏/显示和删除。对象树列表、主图对象和左栏批量控制 SHALL 同步状态；对象为空时显示空状态。

#### Scenario: 指标尚未接入
- **WHEN** 在指标选择器查询一个无匹配的指标
- **THEN** 显示无可用指标结果，图表和图例不变

#### Scenario: 无绘图对象
- **WHEN** 打开空图表的对象树
- **THEN** 显示无绘图对象提示，且不创建绘图对象

#### Scenario: 对象操作同步
- **WHEN** 在对象树隐藏一个矩形，再选择其行并删除
- **THEN** 矩形先隐藏，删除后对象树与主图均不再有该对象

### Requirement: 跳转日期
日期跳转对话框 SHALL 接收本地图表时间格式可表达的 UTC 日期和时间。确认后在当前周期与品种历史中定位至不晚于目标时间的最近 K 线，并将其置于绘图区中央附近；目标超出已加载行情范围时，先请求相应历史。跳转 SHALL 保留价格轴设置，取消日期输入不改变图表。

#### Scenario: 跳转到可见历史之外
- **WHEN** 在 feed 模式提交比当前最早记录更早的有效日期
- **THEN** 请求历史并在目标 K 线载入后将其显示在窗口中

#### Scenario: 取消跳转
- **WHEN** 关闭对话框而未确认
- **THEN** 视野和范围标签保持不变

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册五种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD 和 Bollinger Bands 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能

### Requirement: 指标模板管理
Indicator templates SHALL 打开可访问的模板管理对话框，支持保存当前非空指标列表、重命名和删除模板。名称 SHALL 非空且在同一存储中唯一；保存或重命名为已占用名称时显示错误且保留原模板。无活动指标时保存入口不可用。存储读取或写入失败 SHALL 显示错误状态并保持当前图表不变。

#### Scenario: 保存和重命名模板
- **WHEN** 用户为当前指标列表输入唯一名称并保存，随后将模板重命名为另一可用名称
- **THEN** 模板列表显示保存与重命名后的名称，模板内容仍对应原指标设置

#### Scenario: 删除模板
- **WHEN** 用户删除一个已保存模板
- **THEN** 该模板从列表和存储移除，图表当前指标保持不变

#### Scenario: 存储错误
- **WHEN** 模板存储读取或写入失败
- **THEN** 对话框显示可访问错误提示，现有指标和图表保持可用

### Requirement: 应用指标模板
模板 SHALL 只保存指标定义 id 与输入值，不保存实例 id、行情或计算结果。应用模板时 SHALL 对当前已注册定义重新校验输入并为每个可用配置生成新的唯一实例 id；未知定义 SHALL 被跳过并说明，若没有任何可用配置则 SHALL 保持当前指标列表不变。受控 `indicators` 模式 SHALL 只通过 `onIndicatorsChange` 请求应用结果，未受控模式 SHALL 更新本地指标。

#### Scenario: 应用模板生成新实例
- **WHEN** 用户应用一个包含 SMA 与 RSI 的模板
- **THEN** 两个指标以模板参数重新加入，使用新的唯一实例 id，并按实例规则重算

#### Scenario: 缺少当前定义
- **WHEN** 模板包含当前未注册的指标定义
- **THEN** 该配置不应用并向用户说明；若模板没有剩余可用配置，当前指标列表不变

#### Scenario: 受控图表应用模板
- **WHEN** 在受控指标数组图表中应用模板
- **THEN** 调用 `onIndicatorsChange` 请求模板配置，父属性更新前当前图表指标不变

#### Scenario: 布局与模板分离
- **WHEN** 保存或加载图表布局
- **THEN** 布局只保存当前活动指标配置，不包含模板库记录

### Requirement: 指标实例管理
指标选择 SHALL 为指标添加一个带唯一实例 id 的配置，每个配置可独立设置输入参数并移除。指标数组受 `indicators` 控制时 SHALL 仅通过 `onIndicatorsChange` 请求变更；未受控时 SHALL 使用 `defaultIndicators` 初始化并内部维护。

#### Scenario: 添加和移除实例
- **WHEN** 依次添加两个相同 SMA，再移除其中一个实例
- **THEN** 另一实例与其计算结果保留

#### Scenario: 受控指标数组
- **WHEN** 使用受控数组添加 RSI
- **THEN** 回调收到包含 RSI 的下一数组，而父属性更新前现有实例不变

#### Scenario: 修改指标参数
- **WHEN** 在指标设置中把 SMA 周期从 9 改为 20
- **THEN** 只更新所选实例并重新计算它的结果

### Requirement: 内置指标计算
内置 SMA/EMA 默认长度为 9，RSI 为 14，MACD 为 12/26/9，Bollinger Bands 为 20/2。SMA 使用收盘简单平均；EMA 以首个完整周期 SMA 为种子并使用 `2/(n+1)`；RSI 使用 Wilder 平滑；MACD 使用快慢 EMA 差及信号 EMA；布林带使用周期均值和总体标准差。预热不足处 SHALL 返回空值，输出时间顺序与输入一一对应，不修改输入。

#### Scenario: 预热和数值稳定
- **WHEN** 以不足 26 根数据计算 MACD，且以恒定收盘价计算 RSI
- **THEN** 未预热的值为空，RSI 在变动为零时为 50，所有有限结果均不为无穷值

#### Scenario: 直播修订
- **WHEN** 同一时间的最新 K 线被 feed 修订
- **THEN** 受影响的指标数值随当前 OHLCV 重算，不新增重复时间点

### Requirement: 指标叠加与副图布局
SMA、EMA 与 Bollinger Bands SHALL 叠加于价格主图并使用主图统一的价格映射。RSI 与 MACD SHALL 各自拥有副图和自动数值轴；所有窗格共享横向时间视野、周期切换与十字光标时间位置。副图 SHALL 可见且仅在存在对应实例时占用空间。

#### Scenario: 主图叠加
- **WHEN** 添加 EMA 与 Bollinger Bands
- **THEN** 两个指标绘制于价格窗格内且不覆盖蜡烛和成交量的视觉层级

#### Scenario: 多个副图
- **WHEN** 同时添加 RSI 和 MACD
- **THEN** 显示两个纵向堆叠的副图，每个窗格具有自己的数值刻度和图例

#### Scenario: 横向联动
- **WHEN** 平移、缩放或切换周期
- **THEN** 所有副图与价格主图显示相同时间范围

### Requirement: 指标图例与设置
每个活动指标 SHALL 在图例显示名称与当前所指 K 线的输出值；指针离开后恢复最新可计算值。图例项 SHALL 提供设置与移除入口；预热中的空值显示占位符，不显示 NaN 或 Infinity。

#### Scenario: 指标值跟随十字光标
- **WHEN** 指针移动至某个预热完成的 K 线
- **THEN** 图例显示该时间点计算值；指针离开后显示最后一根有效计算值

#### Scenario: 移除副图
- **WHEN** 移除 RSI 实例
- **THEN** RSI 图例与副图一同消失，其余指标和时间轴保持同步

### Requirement: 指标计算与数据生命周期
指标 SHALL 使用当前品种、周期聚合后的原始 OHLCV 顺序计算，不受图表样式转换影响。历史前取、周期切换、品种切换和实时更新 SHALL 使对应指标重算或失效清理；主题切换和平移 SHALL 保留实例配置。非有限输入 SHALL 产生空值并保持剩余图表可用。

#### Scenario: 样式切换
- **WHEN** 在 Heikin Ashi 与普通蜡烛之间切换
- **THEN** 指标数值保持基于相同原始聚合收盘计算

#### Scenario: 品种切换清理
- **WHEN** 切换到另一 symbol
- **THEN** 指标配置保留，按新品种数据重算，旧品种计算结果不显示

### Requirement: 绘图对象坐标与生命周期
每个实例的绘图对象 SHALL 由唯一 id、类型、UTC 时间锚点、原始价格锚点、样式及可见/锁定状态组成。坐标在当前价格轴模式中输入并反变换为原始价格保存；缩放、平移、周期切换、图表样式和价格轴模式变化 SHALL 保持对象在相同时间与原始价格。数据源或品种切换 SHALL 清除对象，主题变化 SHALL 保留对象。

#### Scenario: 坐标跨视图保留
- **WHEN** 在某时间和价格画趋势线后切换周期、主题及对数轴
- **THEN** 锚点仍对应同一 UTC 时间和原始价格

#### Scenario: 品种切换清除
- **WHEN** 切换到另一 symbol 或数据源
- **THEN** 原品种绘图不显示在新图表中

### Requirement: 创建趋势线与射线
Trend line 和 Ray SHALL 由两个时间/价格锚点确定。按下首点后显示随指针更新的预览，第二次激活确认对象；Escape 取消预览。Trend line 仅连接两锚点，Ray 从第一锚点沿两点方向延伸到当前可视时间右边缘。

#### Scenario: 创建趋势线
- **WHEN** 选择 Trend line 并在两个不同时间/价格位置依次激活
- **THEN** 创建连接两锚点的趋势线，预览在第二次激活前跟随指针

#### Scenario: 创建射线和取消预览
- **WHEN** 选择 Ray 放置第一点后按 Escape
- **THEN** 不创建对象且清除预览；重新绘制并确认后射线延伸至可视图表右侧

### Requirement: 创建水平线与矩形
Horizontal line SHALL 由一次主窗格激活创建并跨越整个价格绘图区。Rectangle SHALL 由相对角的两个时间/价格锚点创建，预览随指针更新。两类对象 SHALL 捕获原始价格值，受价格轴倒置和模式变化影响时不改变价格。

#### Scenario: 创建水平线
- **WHEN** 选择 Horizontal line 并在主窗格某价格位置激活
- **THEN** 在该原始价格显示贯穿价格绘图区的水平线

#### Scenario: 创建矩形
- **WHEN** 选择 Rectangle 并按下、拖动和确认对角端点
- **THEN** 绘出边界对应两组时间和价格的矩形，移动视窗后仍锚定这些值

### Requirement: Text annotation 创建与编辑
Annotation tools 菜单 SHALL 提供 Text 工具。Text 模式下在价格绘图区点击 SHALL 打开可访问的纯文本编辑器；保存非空文字 SHALL 创建一个由单个 UTC 时间和原始价格锚点确定的文字注释。取消或空文字 SHALL 不创建对象并返回 Cursor。文字内容 SHALL 保留换行；不支持富文本或 HTML。

#### Scenario: 创建文字注释
- **WHEN** 选择 Text，在主窗格点击一个时间/价格位置，输入文字并保存
- **THEN** 文字框显示在该锚点，加入绘图对象和撤销历史，且不改变当前时间/价格视野

#### Scenario: 取消或空文字
- **WHEN** 编辑器为空时尝试保存，或在输入后取消
- **THEN** 不创建文字对象，图表状态不变且恢复 Cursor

#### Scenario: 拖动放置与编辑文字
- **WHEN** 选择文字注释并拖动主体，或在 Object tree 选择 Edit text 并保存新内容
- **THEN** 主体拖动只移动 UTC 时间/价格锚点；文字编辑只改变内容而保留锚点

#### Scenario: 锁定、隐藏和移除文字注释
- **WHEN** 对文字注释执行对象树锁定、隐藏或删除
- **THEN** 注释遵守现有绘图对象状态规则并与 Object tree 同步

#### Scenario: 文字注释布局与历史
- **WHEN** 保存/加载布局或对文字注释执行 Undo/Redo
- **THEN** 布局恢复文字内容、锚点和对象状态；Undo/Redo 恢复对应的创建或编辑；模板内容不写入行情数据

#### Scenario: 文字注释随品种生命周期清理
- **WHEN** 切换品种或数据源
- **THEN** 当前图表实例的文字注释按既有绘图生命周期清除

### Requirement: Icons 图标标记
Icons 菜单 SHALL 提供 Star、Flag、Circle、Arrow 四种原生图标标记。选择标记类型并在价格绘图区点击 SHALL 创建一个以单个 UTC 时间和原始价格为锚点的绘图对象，且不改变当前视野。未启用 Stay in drawing mode 时放置后 SHALL 返回 Cursor；启用时 SHALL 保持当前标记工具。标记 SHALL 遵循现有绘图对象的坐标、选择、锁定/隐藏、历史、布局和品种生命周期规则。

#### Scenario: Icons 菜单和激活态
- **WHEN** 打开 Icons 菜单并选择 Star
- **THEN** 菜单列出 Star、Flag、Circle、Arrow，Star 工具显示为激活状态

#### Scenario: 放置和重复标记
- **WHEN** 选择 Flag 并点击价格绘图区
- **THEN** 在该 UTC 时间和原始价格显示 Flag；Stay in drawing mode 关闭时返回 Cursor，开启时继续可点击放置 Flag

#### Scenario: 选择移动和历史
- **WHEN** 选择 Circle 标记并拖动主体，随后执行 Undo 和 Redo
- **THEN** 标记只沿时间/价格锚点移动，Undo/Redo 恢复移动前后位置

#### Scenario: 布局和图表生命周期
- **WHEN** 保存/加载含 Arrow 标记的布局，随后切换品种或数据源
- **THEN** 布局恢复 Arrow 类型与锚点，切换品种或数据源后旧标记清除

### Requirement: 选择与编辑绘图
选择模式 SHALL 允许选择可见对象、以端点手柄编辑锚点，并拖动对象主体整体移动；点击空白处取消选择。被锁定对象不可被移动或改点，隐藏对象不参与命中。选中对象以非数据颜色的手柄/轮廓区分；Delete 删除选中对象，Escape 取消预览或清除选择。

#### Scenario: 移动和改点
- **WHEN** 选择一个趋势线并拖动主体，再拖动一个端点
- **THEN** 主体移动两个锚点，端点操作只改变对应锚点

#### Scenario: 锁定与隐藏
- **WHEN** 锁定一个对象并尝试拖动，随后隐藏该对象
- **THEN** 锁定期间坐标不变；隐藏后对象不绘制且无法命中

#### Scenario: 删除选择
- **WHEN** 选中一个可见对象并按 Delete
- **THEN** 该对象删除且对象树同步移除

### Requirement: 磁吸与批量对象状态
磁吸 SHALL 将创建或编辑锚点吸附到容差范围内像素距离最近的可见 K 线开、高、低、收值；容差范围无值时保留指针处价格。锁定全部、隐藏全部和清除全部 SHALL 分别切换对应对象状态或删除全部对象。

#### Scenario: OHLC 磁吸
- **WHEN** 磁吸开启且锚点接近一根 K 线的高价
- **THEN** 价格锚定到该 K 线高价；关闭磁吸时可用任意光标价格

#### Scenario: 批量控制
- **WHEN** 执行隐藏全部后再显示全部并清除全部
- **THEN** 对象依次隐藏、恢复可见，最后主图及对象树均为空
