---
name: reference-component-audits
description: 参考：核对组件与主流组件库的功能对照、缺口与取舍时使用（非规则）。
metadata:
  relatedRules: 'frontend/component'
---

# 组件外部调研记录

> 用途：记录 Uilo kit 组件与主流组件库的功能对照、缺口判断与取舍。
> 性质：参考文档，不是规则文件，不参与 `docs/agents/README.md` 登记与 `test:rules` 校验。
> 范围：2026-12-01 复核本轮已实现但缺少外部调研记录的组件；`UMenu`、`UImageViewer`、`UCascader`，以及 2026-12-08 补充的日期时间族、`UTransfer`、`UInputOtp`、`UAutoComplete`、`UMentions` 见文末。
> 最后更新：2026-12-08

## 结论

| 组件              | 参考库                                                        | 当前已覆盖                                                                        | 缺口与取舍                                                               | 决策   |
| ----------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------ |
| `UButtonGroup`    | Ant Design Button/Space.Compact、Element Plus、MUI、shadcn    | `role=group`、`aria-label`、尺寸/变体下发、纵向、满宽、共享边框                   | Separator/Text、split button、Input/Select 组合属组合场景，不塞进按钮组  | 无需改 |
| `UAvatar`         | Ant Design、Element Plus、MUI、Radix、shadcn                  | 图片/文字/图标回退、加载失败回退、尺寸、形状、fit、状态点、插槽、`aria-hidden`    | AvatarGroup/溢出计数应独立组件；`fallbackDelay` 为可选                   | 无需改 |
| `UBadge`          | Ant Design、Element Plus、MUI、shadcn                         | 独立标签语义、语义色、dot、数值截断、showZero、hidden、title                      | children 角标、offset、Ribbon 属不同形态；圆点+文案可后续扩展            | 无需改 |
| `UIcon`           | Ant Design、Element Plus、MUI SvgIcon、Lucide、Iconify        | 57 个预置图标、注册表、具名导出、尺寸/颜色/描边、spin、a11y                       | `rotate`/`flip` 可扩展；Iconify 运行时加载、iconfont、双色图标不建议     | 无需改 |
| `ULink`           | Ant Typography.Link、Element Plus Link、MUI Link              | 路由/外链、target/rel、三态下划线、disabled、激活态、守卫、custom、图标插槽       | 缺少 success/warning/info 视觉类型；README/示例存在无效 `secondary`      | 必须补 |
| `UCarousel`       | Ant Design、Element Plus、shadcn/Embla                        | 自动播放、循环、纵向、拖动、peek、scale、指示器、箭头、键盘、a11y、reduced-motion | fade/adaptiveHeight/indicatorPosition/before-change 可选；卡片/多列后置  | 无需改 |
| `UCountdown`      | Ant Statistic.Timer、Element Plus Countdown                   | countdown/countup、Date/ISO、单位、label、live、事件、前后缀插槽、控制方法        | 可见 `title` 与 label 重叠；dayjs/时区不建议                             | 无需改 |
| `UImage`          | Ant Design、Element Plus、MUI ImageList                       | srcset/sizes、loading/decoding/fetchPriority、fit、占位/回退、preview、状态       | 内置查看器应独立 `UImageViewer`；进度占位可选；ImageList/masonry 不建议  | 无需改 |
| `UAlert`          | Ant Design、Element Plus、MUI、shadcn                         | 语义类型、title、closable、closeLabel、icon、center、banner、filled、slots        | `description`、关闭图标插槽、outlined 可选；ErrorBoundary 不建议         | 必须补 |
| `UAsyncContent`   | Ant Result/Spin/Skeleton、Element Result、MUI/shadcn Skeleton | idle/loading/success/error、Promise、错误态、delay、autoLoad、keep-alive、slots   | `resultStatus`（403/404/500）与空态可选；内置骨架不建议                  | 无需改 |
| `ULoadingBlock`   | Ant Spin、Element Loading、MUI CircularProgress               | open/text/spinnerSize/delay/minDuration/background/inline、命令式、ARIA           | 自带 CSS spinner 与 `USpinner` 双实现，需收敛；percent/fullscreen 不建议 | 待后续 |
| `ULoadingOverlay` | Ant Spin、Element Loading、MUI CircularProgress               | 全屏遮罩、Teleport、滚动锁、delay/minDuration、mask、subComponents、ARIA          | 全局单例 helper 可选；target/指令式不建议                                | 无需改 |
| `ULabel`          | Ant Form.Item、Element Form、MUI InputLabel、Radix、shadcn    | text/slot、htmlFor、labelSuffix、required/requiredMark、disabled、id、size        | 缺少 `invalid` 视觉态；tooltip/floating/asChild 不建议塞进 Label         | 必须补 |

## 已采纳的最小改动

- `ULink`：修正无效 `variant="secondary"` 文档与示例；新增 `success`/`warning`/`info` 视觉类型。
- `UAlert`：新增 `description` 属性与 `close-icon` 插槽。
- `ULabel`：新增 `invalid` 视觉态。
- `ULoadingBlock`：内部 spinner 收敛到 `USpinner`，并补充依赖与样式入口。

## 来源

- Ant Design Button：https://ant.design/components/button
- Ant Design Avatar：https://ant.design/components/avatar
- Ant Design Badge：https://ant.design/components/badge
- Ant Design Icon：https://ant.design/components/icon
- Ant Design Typography：https://ant.design/components/typography
- Ant Design Carousel：https://ant.design/components/carousel
- Ant Design Statistic：https://ant.design/components/statistic
- Ant Design Image：https://ant.design/components/image
- Ant Design Alert：https://ant.design/components/alert
- Ant Design Result：https://ant.design/components/result
- Ant Design Spin：https://ant.design/components/spin
- Ant Design Form：https://ant.design/components/form
- Element Plus Button：https://element-plus.org/en-US/component/button.html
- Element Plus Avatar：https://element-plus.org/en-US/component/avatar.html
- Element Plus Badge：https://element-plus.org/en-US/component/badge.html
- Element Plus Icon：https://element-plus.org/en-US/component/icon.html
- Element Plus Link：https://element-plus.org/en-US/component/link.html
- Element Plus Carousel：https://element-plus.org/en-US/component/carousel.html
- Element Plus Statistic：https://element-plus.org/en-US/component/statistic.html
- Element Plus Image：https://element-plus.org/en-US/component/image.html
- Element Plus Alert：https://element-plus.org/en-US/component/alert.html
- Element Plus Loading：https://element-plus.org/en-US/component/loading.html
- Element Plus Form：https://element-plus.org/en-US/component/form.html
- MUI ButtonGroup：https://mui.com/material-ui/react-button-group/
- MUI Avatar：https://mui.com/material-ui/react-avatar/
- MUI Badge：https://mui.com/material-ui/react-badge/
- MUI SvgIcon：https://mui.com/material-ui/icons/
- MUI Link：https://mui.com/material-ui/react-link/
- MUI ImageList：https://mui.com/material-ui/react-image-list/
- MUI Alert：https://mui.com/material-ui/react-alert/
- MUI CircularProgress：https://mui.com/material-ui/api/circular-progress/
- MUI InputLabel：https://mui.com/material-ui/api/input-label/
- Radix Avatar：https://www.radix-ui.com/primitives/docs/components/avatar
- Radix Label：https://www.radix-ui.com/primitives/docs/components/label
- shadcn Button Group：https://ui.shadcn.com/docs/components/base/button-group
- shadcn Avatar：https://ui.shadcn.com/docs/components/avatar
- shadcn Badge：https://ui.shadcn.com/docs/components/badge
- shadcn Carousel：https://ui.shadcn.com/docs/components/carousel
- shadcn Alert：https://ui.shadcn.com/docs/components/alert
- shadcn Skeleton：https://ui.shadcn.com/docs/components/skeleton
- Lucide Vue：https://lucide.dev/guide/packages/lucide-vue-next
- Iconify Vue：https://iconify.design/docs/icon-components/vue/

## 后续补充

| 组件              | 参考库                                                                                                          | 当前已覆盖                                                                                                                                                                                                          | 缺口与取舍                                                                                                                                                                                                                                                  | 决策   |
| ----------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `UMenu`           | Ant Menu、Element Plus Menu、Radix NavigationMenu                                                               | 纵向/水平、折叠图标、禁用项、受控选中、select、导航语义与可访问名称                                                                                                                                                 | 补齐方向键/Home/End、跳过禁用项、`aria-orientation`；子菜单与横向省略后置                                                                                                                                                                                   | 已增强 |
| `UImageViewer`    | Ant Image preview、Element Plus Image Viewer、Radix Dialog                                                      | 全屏/内联、缩放、旋转、拖动、双指、滚轮、方向键、指示器、焦点恢复、减少动画                                                                                                                                         | 补齐模态焦点循环、Esc 开关、滚轮开关、缩放步长/上下限、内联非模态语义                                                                                                                                                                                       | 已增强 |
| `UCascader`       | Ant Cascader、Element Plus Cascader、Arco Cascader、Naive NCascader、Vant Cascader                              | 逐级单选/多选、搜索与路径高亮、`changeOnSelect`、`expandTrigger`、标签折叠、`loading`、只读/禁用/错误/必填、键盘、移动端层级 tabs、`subComponents` 透传                                                             | 补齐 `fieldNames`、`lazy/loadData`、`filterMethod`、`separator`、`showCheckedStrategy`、`focus/blur/visible-change/remove-tag`；`emitPath`、树形 checkbox 勾选与 `show-all-levels` 明确不做                                                                 | 已补齐 |
| `UCalendar`       | Ant Calendar、Element Plus Calendar、Arco Calendar、Naive Calendar、Vant Calendar、Ant Design Mobile DatePicker | 单选/范围、min/max、disabledDate、周序号、showToday、firstDayOfWeek、只读/禁用、键盘网格、年月快选、触屏滑动、ARIA                                                                                                  | 补齐 `cell` 插槽、`firstDayOfWeek` 0–6、`goMonth/selectDate`；不做 multiple/headerRender/maxRange                                                                                                                                                           | 已补齐 |
| `UDatePicker`     | Ant、Element Plus、Arco、Naive、Vant Calendar、Ant Design Mobile DatePicker                                     | date/month/year/quarter、范围双月、needConfirm、maxRange、shortcuts、editable、showToday、clearable、状态、min/max/disabledDate、触屏面板、subComponents                                                            | 补齐 `singlePanel`、`panelChange`、`cell` 插槽透传；不做 valueFormat/multiple/showTime/unlinkPanels/start-endPlaceholder                                                                                                                                    | 已补齐 |
| `UTimePicker`     | Ant、Element Plus、Arco、Naive、Ant Design Mobile、Vant                                                         | 字符串/范围、format、step、showNow、needConfirm、stepHint、min/max、状态、mobileMode、subComponents、触屏滚轮吸附                                                                                                   | 补齐 disabledHours/Minutes/Seconds、hideDisabledOptions、hourStep/secondStep、defaultTime、changeOnScroll；不做 12 小时制/受控 open/editable/valueFormat/时区                                                                                               | 已补齐 |
| `UDateTimePicker` | Ant DatePicker showTime、Element Plus datetime、Arco、Naive、Ant Design Mobile、Vant                            | Date/ISO、format 秒列、min/max、minTime/maxTime、step、disabledDate、firstDayOfWeek、showWeekNumbers、今天/现在、状态、mobileMode/mobileLayout、subComponents                                                       | 同批补时间列能力；不做 12 小时制/受控 open/precision/tillNow/renderExtraFooter/范围 order/时区                                                                                                                                                              | 已补齐 |
| `UTransfer`       | Ant、Element Plus、Arco、Naive（Vant/Ant Design Mobile 无同名）                                                 | dataSource/modelValue、titles、searchable/filterable、selectAll、oneWay、targetOrder、状态、emptyText、size/listHeight、item/empty 插槽、subComponents、search/selectChange/change/confirm、触屏逐项                | 补齐 `filterMethod`、`status`、`move`、`footer`；不做受控 selectedKeys/rowKey/actions/virtualScroll/pagination/simple                                                                                                                                       | 已补齐 |
| `UInputOtp`       | Ant Input.OTP、shadcn InputOTP、HeroUI（Element/Arco/Vant/Ant Design Mobile 无同名）                            | length、modelValue、type、mask、formatter、autoComplete、separator、disabled/readOnly、size、status、autoSubmit、cellLabel、aria*、update/change/complete/focus/blur                                                | 补齐 `pattern`、`inputMode`、`name`、`input`、`warning`、`blur()`；不做组合 Group/Slot/variant/整值正则/RTL/函数式分隔符                                                                                                                                    | 已补齐 |
| `UAutoComplete`   | Ant、Element Plus、Arco、Naive、MUI、shadcn Combobox（Ant Design Mobile/Vant 无独立）                           | options/fetchSuggestions/debounce/minLength/clearable/triggerOnFocus/selectWhenUnmatched/highlightFirstItem/loopNavigation/hideLoading/allowFreeInput/mobileMode/subComponents；update/search/change/select；多插槽 | 补齐 `filterOption`、`caseSensitive`、`placement`、`focus/blur`、`blur()`；不做受控 open/backfill/multiple/groupBy/popupRender/虚拟滚动；移动端改为内联候选                                                                                                 | 已补齐 |
| `UMentions`       | Ant Mentions、Naive Mention（Element/Arco/Vant/shadcn/MUI 无）                                                  | modelValue/options/trigger/prefix/split/whole/filterable/rows/maxlength/loading/emptyText/mobileMode/subComponents；update/search/select                                                                            | 补齐 `filterOption`、`validateSearch`、`invalid`、`required`、`size`、`placement`、`focus/blur`、option/empty/loading 插槽；不做 autoSize/type=textarea/allowClear/远程 fetch；移动端改为内联候选                                                           | 已补齐 |
| `UTreeSelect`     | Ant、Element Plus、Arco、Naive、Ant Design Mobile、Vant                                                         | 单选/多选、勾选联动、checkStrictly、showCheckedStrategy、搜索与自定义过滤、路径、默认/受控展开、清除、禁用、错误、移动 sheet/columns/drill、subComponents、node/prefix/suffix/empty/footer 插槽                     | 补齐 fieldNames、readOnly、min/max、needConfirm、open/defaultOpen、update:open/focus/blur、tag/maxTagPlaceholder/loading/标题与 footer 插槽；不做 loadData/labelInValue/maxTagCount=responsive/virtual/treeDataSimpleMode/popupRender/treeLine/switcherIcon | 已补齐 |

补充来源：

- Ant Design Menu：https://ant.design/components/menu
- Element Plus Menu：https://element-plus.org/en-US/component/menu.html
- Radix NavigationMenu：https://www.radix-ui.com/primitives/docs/components/navigation-menu
- Ant Design Image：https://ant.design/components/image
- Element Plus Image：https://element-plus.org/en-US/component/image.html
- Radix Dialog：https://www.radix-ui.com/primitives/docs/components/dialog
- Ant Design Cascader：https://ant.design/components/cascader
- Element Plus Cascader：https://element-plus.org/en-US/component/cascader.html
- Arco Design Cascader：https://arco.design/vue/component/cascader
- Naive UI Cascader：https://www.naiveui.com/en-US/os-theme/components/cascader
- Vant Cascader：https://vant-ui.github.io/vant/#/en-US/cascader
- Ant Design DatePicker：https://ant.design/components/date-picker
- Ant Design TimePicker：https://ant.design/components/time-picker
- Ant Design Transfer：https://ant.design/components/transfer
- Ant Design Mentions：https://ant.design/components/mentions
- Ant Design AutoComplete：https://ant.design/components/auto-complete
- Ant Design Input.OTP：https://ant.design/components/input#input-otp
- Element Plus DatePicker：https://element-plus.org/en-US/component/date-picker.html
- Element Plus TimePicker：https://element-plus.org/en-US/component/time-picker.html
- Element Plus Transfer：https://element-plus.org/en-US/component/transfer.html
- Arco Design DatePicker：https://arco.design/vue/component/date-picker
- Arco Design TimePicker：https://arco.design/vue/component/time-picker
- Arco Design Transfer：https://arco.design/vue/component/transfer
- Naive UI DatePicker：https://www.naiveui.com/en-US/os-theme/components/date-picker
- Naive UI TimePicker：https://www.naiveui.com/en-US/os-theme/components/time-picker
- Naive UI Transfer：https://www.naiveui.com/en-US/os-theme/components/transfer
- Naive UI Mention：https://www.naiveui.com/en-US/os-theme/components/mention
- Vant Calendar：https://vant-ui.github.io/vant/#/en-US/calendar
- Vant DatePicker：https://vant-ui.github.io/vant/#/en-US/date-picker
- Vant TimePicker：https://vant-ui.github.io/vant/#/en-US/time-picker
- Ant Design Mobile DatePicker：https://mobile.ant.design/components/date-picker
- Ant Design Mobile AutoComplete：https://mobile.ant.design/components/auto-complete

## 联动修复

- `USelect` 的 `adaptive=false` 现在会传给 `UDropdown`；`useAnchorStyle` 新增 `adaptive` 开关，关闭时保持指定方向且不做视口翻转/夹取，修复 `adaptive=false 时保持向下` 用例。
