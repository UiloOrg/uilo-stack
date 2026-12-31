---
name: record-mobile-touch-adaptation
description: 记录：查看移动端与触屏适配进度、待办和证据时使用（非规则，执行前核实）。
metadata:
  relatedRules: 'engineering/architecture, frontend/mobile-touch'
---

# 移动端与触屏适配方案

> 状态：实施中（2026-12-07）
> 规则：`docs/agents/frontend/mobile-touch.md`
> 统一响应式底座：`docs/reference/architecture/responsive-adaptation.md`（2026-12-08 定稿；单位、断点、容器查询与测试以该文为准）
> 目标：桌面行为不变，触屏按输入能力与可用宽度切换交互表面；新增 TreeSelect 组合 Select 触发器与 Tree 内容。

## 0. 实施状态

已完成：

- 方案与公用规则：《移动端与触屏交互》专题、frontend README 与父规则索引登记。
- `useInputMode()`：响应式输入能力，支持 `data-uilo-touch` / `data-uilo-mobile="off"`。
- 移动审计：修正 color-picker / radio-group 选择器，触控目标同时校验宽高，移动页注入 `data-uilo-touch`。
- UTree：`defineExpose`、多选 `selectedKeys`、`checkOnSelect`、`depthOffset`、触屏行高/箭头热区/缩进 clamp。
- Select/TreeSelect 移动面板：打开时锁定页面滚动，底部提供浅灰色“取消”操作；选项 48px/16px。
- 移动统一层：新增 `UDrawerActions` 统一 7 个抽屉选择器的取消/确认按钮；新增 `componentsDefault.UPicker.props.mobileMode` 统一切换模式；`UAutoComplete`/`UMentions` 同样读取该共享配置。
- Select 触屏触发器样式修复：修复 Vue scoped `:global(html[data-uilo-touch]) .x` 编译丢选择器的问题，改为 `:global(html[data-uilo-touch] .x)`；触发器圆角、16px、紧凑标签与 44px 伪元素热区实际生效。
- 触屏字号/行高：Tree/Select 行文字 16px、行高 48px；Select 面板选项 48px；Tree 缩进在粗指针下收敛到 20px/级。TreeSelect 触发器标签触屏使用 md 尺寸。
- TreeSelect Vant 式双栏：新增 `mobileLayout: auto | tree | drill | columns`；深度 ≤2 默认 columns，>2 默认 drill；左栏 1/3 分类、右栏 2/3 选项、独立滚动、右侧选中图标。
- Android 平板：触屏交互表面统一改用 `coarsePointer`，不再受 `width < 768` 限制；Select/TreeSelect/ColorPicker/Pagination 已修复，并新增 800×1280 平板 E2E。Select 触发器改为触屏圆角、16px 字号、紧凑标签（44px 伪元素热区）、面板内搜索，打开时不再抢占键盘。
- TreeSelect：新增 `@uilo/kit-tree-select` 核心包，组合 UTree + 桌面 Popover + 触屏 Drawer，支持单选/多选/勾选/搜索/路径/drill/多选草稿确认；中英示例、README 与 subComponents 透传已补齐。
- Table：移动排序条、表格语义角色、thead 视觉隐藏、hover 门控。
- Dropdown / Popover：最大高度内部滚动、Popover 触屏 hover 降级、视口宽度限制；UDropdown 新增 `dock="bottom"`，USelect 紧凑触屏复用为底部面板并在面板内提供搜索。
- Descriptions / Timeline / Segmented / ButtonGroup / Skeleton：单列 span 重置、alternate 折叠、触屏 44px 与横向滚动、窄屏纵向堆叠、`100dvh`。
- InputNumber / Rate：触屏步进器与星级热区 44px，触屏整星、hover 门控。

- B 类组件：Tag/Card/Collapse/Alert/Result/Breadcrumb/Steps/Dialog/Drawer/Popconfirm/ImageViewer/Carousel/List/Input/Textarea/Upload/Link 补齐 44px 热区与 hover 门控。
- 布局 A 类：AppShell 覆盖层与安全区、Splitter 窄屏纵向、Sticky 动态视口、Tabs 滚动吸附、ButtonGroup 纵向堆叠。

待实施：

- 触发器复用评估：不新增 `UPickerTrigger` 公共包；Select 与 TreeSelect 触发器结构差异大（过滤输入/路径标签/多选确认），共享 token 与 `UDropdown dock` 已足够，避免为抽象而抽象。
- TreeSelect 暂以父仓内包存在；远程子仓拆分需建仓/推送授权，已移除未完成的 `.gitmodules` 声明，不阻塞功能与 CI。
- 全量 320/375/768/平板/暗色截图与全仓 CI（当前各组件 CI 与移动 E2E 已分散通过）。

## 1. 结论

| 分类                      |            数量 | 含义                                                  |
| ------------------------- | --------------: | ----------------------------------------------------- |
| 需要专属移动交互方案      | 21 + TreeSelect | 交互表面、导航结构或信息架构必须变化                  |
| 只需触屏尺寸与 hover 隔离 |              19 | DOM/行为不变，补 44px 热区、16px 输入字号、hover 门控 |
| 无需移动专属方案          |              26 | 纯展示、无交互，或已由 token 覆盖                     |

统一判定：`any-pointer: coarse` 判触控热区，主指针/最后输入类型判移动交互表面，容器查询判组件可用宽度，任务类型决定表格卡片/横滚。所有移动分支必须支持 `html[data-uilo-touch]` 与 `data-uilo-mobile="off"`。

## 2. 全局底座

1. `useInputMode()`：响应式返回 `coarsePointer`、`noHover`、`compactTouch`。
2. 独立控件 44×44、行内 24×24；输入字号 ≥16px（`max(16px, 1rem)`）；字号 rem 跟随用户设置，布局 px 不随根字号。
3. hover 统一包进 `@media (hover: hover) and (pointer: fine)`。
4. 安全区 `--uilo-safe-area-*`，全屏层用 `dvh`，浮层接 `visualViewport`。
5. 锚定浮层必须有 `max-height` + 内部滚动；触屏打开不抢焦点。
6. 移动面板统一由 `@uilo/kit-drawer` 的 `UDrawerMobile` 承担：固定底部、默认 `min(80dvh, 640px)`、`padded=false` 由选择面板显式传入；`useMobileDrawer` 只负责 `auto/popover/sheet` 判定。
7. 底部操作统一由 `UDrawerActions` 承担：取消/确认的文案、显隐、禁用与触屏热区只实现一份；选择器不得自写 footer 按钮。
8. `componentsDefault.UDrawerMobile` 是移动抽屉外观的唯一默认配置入口；`componentsDefault.UDrawer` 不影响移动抽屉。
9. `componentsDefault.UPicker.props.mobileMode` 是选择类组件移动模式的唯一共享配置入口；优先级为组件显式 `mobileMode` > `UPicker` > `auto`。
10. 修正 `packages/kit/tests/mobile/audit.ts`：真实选择器、宽高热区、`data-uilo-touch`。

## 3. 全组件 Review

### 3.1 A 类：需要移动专属方案

| 组件         | 问题                           | 方案                                         |
| ------------ | ------------------------------ | -------------------------------------------- |
| ButtonGroup  | 负边距连接，窄屏无换行/滚动    | ≤480px 纵向堆叠或横向滚动                    |
| AppShell     | 侧栏不收缩，320px 主区不可用   | 侧栏转抽屉，Header/Footer 接安全区           |
| Splitter     | 8px 分割条，不自动纵向         | 窄屏纵向，44px 热区，限制最小面板            |
| Sticky       | fixed 降级不响应动态视口       | `visualViewport` + `ResizeObserver` + 安全区 |
| Tabs         | 隐藏滚动条无吸附，card 溢出    | scroll-snap + 边缘提示，card 可滚动          |
| Select       | 锚定浮层、固定 240px、键盘遮挡 | 触屏底部面板，搜索内置，多选确认             |
| InputNumber  | 步进按钮 32px，右侧堆叠过小    | 44px 步进器，右侧改横向                      |
| Rate         | 20px 星、10px 半星             | 触屏整星 + 44px 热区                         |
| Slider       | 轨道不能连续拖动，thumb 16px   | pointermove 拖轨，44px thumb，双滑块 z-index |
| ColorPicker  | 220px 面板、12px Hex 输入      | 底部面板，44px 色块，16px 输入               |
| Toast        | 无安全区，触屏无法暂停/关闭    | 安全区定位，触屏关闭与暂停                   |
| Menu         | horizontal 窄屏溢出            | 溢出菜单/抽屉，44px item                     |
| Pagination   | 媒体查询只读一次，控件 34px    | 响应式输入模式，44px 控件                    |
| Segmented    | 24–32px 高，无滚动             | 44px，横向滚动/换行                          |
| Skeleton     | 100vh + 固定坐标               | `dvh` + 容器重测                             |
| Dropdown     | 无 max-height，长菜单不可达    | 最大高度 + 内部滚动/底部面板                 |
| Popover      | hover 触屏失效，320px 固定宽   | click 降级，视口宽 + max-height              |
| Descriptions | 单列不重置 span，边框残留      | 单列 `grid-column: 1 / -1`，清边框           |
| Table        | 卡片模式无排序，表格语义风险   | 排序条，ARIA 语义，容器查询                  |
| Timeline     | alternate 三列窄屏塌陷         | ≤640px 折叠单侧                              |
| Tree         | 16px 箭头，深缩进溢出          | 44px 热区，缩进 clamp，drill                 |
| TreeSelect   | 新增                           | 见第 4 节                                    |

### 3.2 B 类：只需触屏尺寸与 hover 隔离

`Button`、`Link`、`Tag`、`Card`、`Collapse`、`Alert`、`Result`、`Breadcrumb`、`Steps`、`Dialog`、`Drawer`、`Popconfirm`、`ImageViewer`、`Carousel`、`List`、`Input`、`Textarea`、`RadioGroup`、`Upload`。

主要补齐：关闭/清除/指示器/文件操作 44px；卡片 hover 抬升门控；各组件 hover 门控；ImageViewer 工具栏安全区与 `dvh`；Carousel 指示点 44px、触屏暂停。

### 3.3 C 类：无需移动专属方案

`Avatar`、`Badge`、`Icon`、`Typography`、`AspectRatio`、`Divider`、`Grid`、`Stack`、`Toolbar`、`Form`、`FormField`、`Label`、`Checkbox`、`CheckboxGroup`、`Radio`、`Switch`、`AsyncContent`、`LoadingBlock`、`LoadingOverlay`、`Progress`、`Spinner`、`Countdown`、`Image`、`Statistic`、`Popup`、`Tooltip`。

`Form`/`FormField` 的 left/inline 由调用方在窄屏切换；`Popup`/`Tooltip` 已有的移动能力保留，但统一接入 `useInputMode`。

## 4. TreeSelect

### 4.1 定位

- 路径：`packages/kit/packages/form/tree-select`
- 包名：`@uilo/kit-tree-select`
- 组件：`UTreeSelect`
- 分类：`form`
- 版本：`0.1.0`
- 仓库：`UiloOrg/kit-tree-select`

### 4.2 组合关系

```text
UTreeSelect
├── UTreeSelect 触发器   # 标签、路径、占位、清除、箭头
├── UPopover              # 桌面锚定面板 + 搜索 + UTree
├── UDrawer(side=bottom)  # 紧凑触屏底部面板
└── UTree                 # 树渲染、键盘、勾选联动、展开、drill
```

不 fork USelect/UTree。前置增强：

- `UTree`：`defineExpose`、`multiple` + `selectedKeys`、节点 `selectable`、`checkOnSelect`、`depthOffset`、触屏热区；drill 导航由 TreeSelect 负责。
- `UPopover`：`matchWidth`、`adaptive`、`maxHeight`。

### 4.3 API

```ts
export interface TreeSelectNode extends TreeNode {
  selectable?: boolean;
}

export interface Props {
  modelValue?: string | string[];
  nodes: TreeSelectNode[];
  multiple?: boolean;
  checkable?: boolean;
  checkStrictly?: boolean;
  showCheckedStrategy?: 'all' | 'parent' | 'child';
  placeholder?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  invalid?: boolean;
  required?: boolean;
  clearable?: boolean;
  loading?: boolean;
  searchable?: boolean;
  filterMethod?: (query: string, node: TreeSelectNode) => boolean;
  maxTagCount?: number;
  collapseTags?: boolean;
  showPath?: boolean;
  pathSeparator?: string;
  emptyText?: string;
  noMatchText?: string;
  defaultExpandAll?: boolean;
  defaultExpandedKeys?: string[];
  expandedKeys?: string[];
  mobileMode?: 'auto' | 'popover' | 'sheet';
  mobileLayout?: 'auto' | 'tree' | 'drill' | 'columns';
  treeMode?: 'auto' | 'tree' | 'drill';
  placement?: 'bottom' | 'top';
  adaptive?: boolean;
  id?: string;
  name?: string;
  ariaLabel?: string;
  ariaLabelledby?: string;
  ariaDescribedby?: string;
  subComponents?: SubComponents;
}
```

事件：`update:modelValue`、`change`、`select`、`update:expandedKeys`、`expand`、`check-change`、`search`、`clear`、`removeTag`、`visibleChange`。

插槽：`node`、`prefix`、`suffix`、`empty`、`footer`。

暴露：`root`、`subComponents.{popover,drawer,tree}`、`focus`、`open`、`close`、`clear`。

`subComponents` 支持 `popover`、`drawer`、`tree` 的 props/events/slots；外层语义插槽优先。

### 4.4 选择模型

| 模式            | modelValue | 说明                  |
| --------------- | ---------- | --------------------- |
| 单选            | `string`   | 点击可选中节点后关闭  |
| 多选非勾选      | `string[]` | 点击切换选中          |
| 多选勾选        | `string[]` | 父子联动由 UTree 负责 |
| `checkStrictly` | `string[]` | 不联动，忽略 strategy |

`showCheckedStrategy`：

- `child`（默认）：只返回叶子键。
- `parent`：返回最高层全选父节点；部分选中返回叶子。
- `all`：返回全部勾选键。
- 返回值与标签展示使用同一策略。

### 4.5 桌面与移动

- 桌面：`UPopover` + 搜索 + UTree；`matchWidth`、`adaptive`、`maxHeight`。
- 紧凑触屏：`UDrawer(side="bottom")`，`size="min(80dvh, 640px)"`；搜索吸顶；多选草稿值 + 取消/完成；单选点击即关闭。
- `treeMode="auto"`：深度 ≤3 普通触屏树，>3 用 drill；drill 由 TreeSelect 提供面包屑 + 返回 + 当前层级，UTree 通过 `depthOffset` 保持 ARIA 层级。
- 搜索在 drill 模式显示扁平结果，清空恢复当前层级。
- 触屏不自动聚焦搜索框；关闭返回触发器。
- 深树/大数量：首期扁平 Map + 可见节点；二期懒加载与虚拟滚动。

### 4.6 可访问性

- 触发器 `role="combobox"`、`aria-expanded`、`aria-controls`、`aria-haspopup="tree"`。
- 面板 `role="tree"` / `aria-multiselectable`；节点 `aria-level`、`aria-expanded`、`aria-selected`、`aria-checked`。
- 底部面板 `role="dialog"`；搜索明确 label；已选数量 `aria-live="polite"`；关闭返回焦点。

### 4.7 测试

- 单元：单选/多选/勾选/strategy/checkStrictly、搜索祖先、标签折叠、受控展开、ARIA、subComponents。
- 桌面 E2E：锚定面板、搜索、选择、关闭、焦点返回。
- 触屏 E2E：底部面板、贴底、≤80dvh、安全区、44px、多选确认、drill、深树无溢出。
- 文档：中英文示例、`docs:gen` 两次无 diff、`i18n-missing` 为空。

## 5. 实施顺序

1. P0：`useInputMode`、审计修正、UTree 增强、UPopover 增强。
2. P1：USelect 移动面板、TreeSelect、Dropdown/Popover、Table、UTree 触屏/drill。
3. P2：InputNumber、Rate、Slider、ColorPicker、Toast、Skeleton、Menu、Pagination、Segmented、Descriptions、Timeline。
4. P3：AppShell、Splitter、Sticky、Tabs、ButtonGroup、B 类触屏收尾、全量截图。

## 6. 验收

- A 类组件有移动专项 E2E；B 类通过 44×44 宽高热区与 hover 门控；C 类无结构性问题。
- `data-uilo-touch` 可触发移动布局。
- 浮层有最大高度/滚动/安全区/焦点返回；表格卡片排序可用；树深树不溢出。
- `pnpm lint`、`pnpm typecheck`、相关测试、`pnpm test:rules` 通过。

## 7. Vant TreeSelect 对照与移动端样式升级

参考 Vant `TreeSelect` 的移动端指标：

- 字号 `font-size-md`，左右双栏 1:2。
- 左栏 nav item `padding: 14px 12px`，右栏 item `height: 48px`。
- 选中项右侧 16px 图标，激活色为主色。
- 左栏 `background`、右栏 `background-2`，两栏独立滚动。
- 固定高度（默认 300px），触屏滚动。

当前问题：

- Tree/TreeSelect 行文字 13px，移动端偏小；标签 13px。
- 只支持缩进树/drill，缺少 Vant 式“左分类 + 右选项”双栏。
- 深树缩进与 44px 箭头共同压缩内容宽度。
- Select 选项/分组仍是 13/12px，触发器和面板字号不统一。

方案：

1. 触屏字号与密度 token：树/选择器行文字 15–16px，item 高度 48px，分组 14px，标签 14px。
2. TreeSelect 新增 `mobileLayout: 'auto' | 'tree' | 'drill' | 'columns'`：
   - 深度 ≤2 默认 `columns`；深度 >2 默认 `drill`；`tree` 可强制缩进树。
   - `columns`：左栏一级/当前层级 1/3，右栏子节点 2/3，独立滚动；左栏激活底色 + 左强调线；右栏 48px 行 + 右侧选中图标。
   - 右栏分支点击进入下一层，面包屑保留层级；搜索切换为扁平结果。
   - 多选在右栏显示复选框，底部保留已选数量/取消/完成。
3. Tree 独立组件：保持缩进树语义，移动端行高 48、字号 15–16、标签最多两行；缩进收敛到 20–24px/级，超出用 drill。
4. Select：选项/分组/标签统一触屏字号（16/14/14），选项 48px；面板与触发器字号一致。
5. 视觉：左栏 `bg-subtle`、右栏 `bg-surface`；激活项左强调线 + 主色文字；选中图标 16px；只对 `hover: hover` 生效。
6. 验证：320/375/390/800 宽度 + 深色；断言字号、48px 行、双栏独立滚动、深树无溢出、多选底部操作。

## 8. 参考 Vant 的触发器/面板/内容拆分

Vant 的可复用点：

- `Picker` 只负责内容与 toolbar，不包含 Popup/触发器。
- `Popup` 只负责遮罩、定位、滚动锁。
- `DropdownMenu` = 菜单栏触发器 + Popup + 选项内容。
- Picker toolbar：高 44px，取消浅灰、标题居中、确认主色，可 top/bottom。
- Picker 选项：居中、字号 lg、行高固定。
- DropdownMenu：栏高 48px、item 居中、标题 15px、面板最大高度 80%。

当前差距：

- `USelect` 把触发器、UDropdown、选项、移动 footer 写在一个组件里。
- `UTreeSelect` 触发器与面板壳重复实现。
- 没有独立的内容层，Select/TreeSelect 无法共享同一套移动 toolbar/居中/全宽规则。

目标拆分：

1. `UPickerTrigger`：只负责触发器显示（标签、路径、清除、箭头、ARIA）。
2. `UPicker`：只负责内容（list / tree / columns + search + toolbar），不包含 Popup。
3. `UPickerSurface`：复用 `UDropdown` / `UDrawer` / `UPopup`；只负责位置、全宽、遮罩、滚动锁、安全区。
4. `USelect`、`UTreeSelect`、`UDropdownMenu` 都变成薄组合层。

移动样式规则：

- 面板全宽：`width: 100vw`、左右 0、底部安全区、仅顶部圆角。
- 选项居中：文字居中，选中图标绝对定位到右侧，行高 48。
- Toolbar：取消浅灰、标题居中、确认主色；支持 `actionPosition: 'top' | 'bottom'`。
- DropdownMenu 栏：高 48、item 居中、横向可滚动。

迁移顺序：

1. 当前组件先补居中与全宽（低风险）。
2. 抽 `UPickerTrigger`，Select/TreeSelect 接入。
3. 抽 `UPicker` 内容层，迁移 list/tree/columns 与 toolbar。
4. 抽 `UDropdownMenu` 组合层。
5. 用 390/800 宽度 + 深色截图回归。

### 实施结果（本轮）

- P0 居中/全宽：Select 移动选项居中、选中图标绝对定位右侧；选择面板 100% 视口宽；Dropdown 停靠面板菜单项居中。
- 纯移动端标记：底部面板、columns 双栏、移动工具栏注入 `data-uilo-mobile-only`；PC 不渲染。
- PC 回归：1280×900 下 Select 不 dock、不居中、字体保持桌面 13px、无移动取消栏。
- Tokens 审计：字号、行高、间距、颜色、圆角均使用 tokens；移动样式仅 `pointer: coarse` 与 `html[data-uilo-touch]`，移除 `any-pointer`，不命中鼠标优先的触屏 PC。
- 分层评估：现有 `UDropdown`／`UDrawer` 已承担 Surface，`UTree` 与 Select 列表承担 Content；新增 `UPicker`/`UPickerTrigger` 会与两者重复。本轮不新增重复公共包，保持薄组合与 token 共享。
