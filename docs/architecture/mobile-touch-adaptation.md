# 移动端与触屏适配方案

> 状态：实施中（2026-12-07）
> 规则：`docs/agents/frontend/移动端与触屏交互.md`
> 目标：桌面行为不变，触屏按输入能力与可用宽度切换交互表面；新增 TreeSelect 组合 Select 触发器与 Tree 内容。

## 1. 结论

| 分类                      |            数量 | 含义                                                  |
| ------------------------- | --------------: | ----------------------------------------------------- |
| 需要专属移动交互方案      | 21 + TreeSelect | 交互表面、导航结构或信息架构必须变化                  |
| 只需触屏尺寸与 hover 隔离 |              19 | DOM/行为不变，补 44px 热区、16px 输入字号、hover 门控 |
| 无需移动专属方案          |              26 | 纯展示、无交互，或已由 token 覆盖                     |

统一判定：`pointer: coarse` 判触屏能力，`width < 768` 判紧凑触屏，容器查询判组件可用宽度，任务类型决定表格卡片/横滚。所有移动分支必须支持 `html[data-uilo-touch]` 与 `data-uilo-mobile="off"`。

## 2. 全局底座

1. `useInputMode()`：响应式返回 `coarsePointer`、`noHover`、`compactTouch`。
2. 触屏目标 44×44，宽高同时审计；输入字号 ≥16px。
3. hover 统一包进 `@media (hover: hover) and (pointer: fine)`。
4. 安全区 `--uilo-safe-area-*`，全屏层用 `dvh`，浮层接 `visualViewport`。
5. 锚定浮层必须有 `max-height` + 内部滚动；触屏打开不抢焦点。
6. 移动结构统一复用 `UDrawer(side="bottom")` / `UPopup`，不各写一套。
7. 修正 `packages/kit/tests/mobile/audit.ts`：真实选择器、宽高热区、`data-uilo-touch`。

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
├── UPickerTrigger        # 共用触发器：标签、占位、清除、箭头、尺寸
├── UPopover              # 桌面锚定面板 + 搜索 + UTree
├── UDrawer(side=bottom)  # 紧凑触屏底部面板
└── UTree                 # 树渲染、键盘、勾选联动、展开、drill
```

不 fork USelect/UTree。前置增强：

- `UPickerTrigger`：从 USelect 抽取，Select/TreeSelect 共用。
- `UTree`：`defineExpose`、`multiple` + `selectedKeys`、节点 `selectable`、触屏热区、`mobileMode`/drill。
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
- `treeMode="auto"`：深度 ≤3 普通触屏树，>3 用 drill；drill 提供面包屑 + 返回 + 当前层级。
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

1. P0：`useInputMode`、审计修正、`UPickerTrigger`、UTree 增强、UPopover 增强。
2. P1：USelect 移动面板、TreeSelect、Dropdown/Popover、Table、UTree 触屏/drill。
3. P2：InputNumber、Rate、Slider、ColorPicker、Toast、Skeleton、Menu、Pagination、Segmented、Descriptions、Timeline。
4. P3：AppShell、Splitter、Sticky、Tabs、ButtonGroup、B 类触屏收尾、全量截图。

## 6. 验收

- A 类组件有移动专项 E2E；B 类通过 44×44 宽高热区与 hover 门控；C 类无结构性问题。
- `data-uilo-touch` 可触发移动布局。
- 浮层有最大高度/滚动/安全区/焦点返回；表格卡片排序可用；树深树不溢出。
- `pnpm lint`、`pnpm typecheck`、相关测试、`pnpm test:rules` 通过。
