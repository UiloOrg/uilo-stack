# 组件外部调研记录

> 用途：记录 Uilo kit 组件与主流组件库的功能对照、缺口判断与取舍。
> 性质：参考文档，不是规则文件，不参与 `docs/uilo-rules/docs/agents/README.md` 登记与 `test:rules` 校验。
> 范围：2026-12-01 复核本轮已实现但缺少外部调研记录的组件；`UMenu`、`UImageViewer` 的补充调研见文末。
> 最后更新：2026-12-01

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

| 组件           | 参考库                                                     | 当前已覆盖                                                                  | 缺口与取舍                                                                | 决策   |
| -------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------ |
| `UMenu`        | Ant Menu、Element Plus Menu、Radix NavigationMenu          | 纵向/水平、折叠图标、禁用项、受控选中、select、导航语义与可访问名称         | 补齐方向键/Home/End、跳过禁用项、`aria-orientation`；子菜单与横向省略后置 | 已增强 |
| `UImageViewer` | Ant Image preview、Element Plus Image Viewer、Radix Dialog | 全屏/内联、缩放、旋转、拖动、双指、滚轮、方向键、指示器、焦点恢复、减少动画 | 补齐模态焦点循环、Esc 开关、滚轮开关、缩放步长/上下限、内联非模态语义     | 已增强 |

补充来源：

- Ant Design Menu：https://ant.design/components/menu
- Element Plus Menu：https://element-plus.org/en-US/component/menu.html
- Radix NavigationMenu：https://www.radix-ui.com/primitives/docs/components/navigation-menu
- Ant Design Image：https://ant.design/components/image
- Element Plus Image：https://element-plus.org/en-US/component/image.html
- Radix Dialog：https://www.radix-ui.com/primitives/docs/components/dialog

## 联动修复

- `USelect` 的 `adaptive=false` 现在会传给 `UDropdown`；`useAnchorStyle` 新增 `adaptive` 开关，关闭时保持指定方向且不做视口翻转/夹取，修复 `adaptive=false 时保持向下` 用例。
