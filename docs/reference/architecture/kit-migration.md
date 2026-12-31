---
name: architecture-kit-migration
description: 参考：迁移、整理或核对 kit 组件与仓库结构时使用（非规则）。
metadata:
  relatedRules: 'engineering/architecture'
---

# Kit 迁移方案：base-vue → @uilo/kit

> 状态：执行中（2026-11-16 制定，2026-11-27 同步当前结构）
> 适用：`packages/kit` 的组件子库新增、功能补齐与 base-vue 能力判定
> 依据：`docs/reference/architecture/overview.md` §27、`docs/agents/frontend/`
> 原则：架构不变——每个组件 = 独立 npm 包 + 独立 Git 仓 + kit submodule；未发布，不做兼容。

## 1. 目标与非目标

**目标**

- 把 base-vue 中仍适用于桌面 Launcher/Admin 的**通用 UI 能力**迁入 kit。
- 补齐 §27.9 列出的真实缺口：Tabs 高级能力、Avatar、Steps、InputNumber、Upload、Image/Viewer、Carousel、Countdown、Sticky、Loading。
- 每个迁移项都有明确的 API、a11y、测试、文档与独立仓落地路径。

**非目标**

- 不做 base-vue 全量对齐。
- 不迁移动端专属交互（下拉刷新、无限滚动、索引列表、瀑布流、触屏 mixin）。
- 不把宿主能力（请求、用户、埋点、微信、加密、播放器）放进 kit；前端导航与运行时多语言作为 `functions` 子库进入 kit（`@uilo/kit-navigation`、`@uilo/kit-i18n`）。
- 不保留 Vue 2 / rem / fastclick / `$on` / 过滤器 / icon font 的旧机制。
- 不做兼容层；旧 API 直接按新设计重写。

## 2. 判定规则

按顺序判断，命中即停止：

1. **不是前端能力**：需要 Node/Electron/服务端特权或定义跨端协议 → `@uilo/shared` / `@uilo/bridge` / `@uilo/sdk` / `@uilo/tracker` 或业务应用；可在浏览器独立运行的函数/类库（location、i18n-vue、clipboard 等）属于 kit `functions`。
2. **只服务单一业务**（商城、红包、直播、佣金、店铺等级）→ 业务应用，不进 kit。
3. **只服务移动端交互**（触屏、下拉刷新、无限滚动、返回拦截、底部 tab）→ 不迁 kit。
4. **Vue 2 或旧移动端基建**（fastclick、flexible、mixins、过滤器、icon font、better-scroll）→ 用 Vue 3/浏览器原生等价物替代。
5. **现有 kit 组件可扩展或组合** → 扩展现有组件，禁止新增重复组件。
6. **其余通用 UI** → 进入迁移批次。

## 3. 源清单与目标映射

### 3.1 已覆盖（不再迁移）

| base-vue                                                               | kit 对应                                                                                          | 备注                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| button                                                                 | `UButton`                                                                                         | 另补 loading 颜色/尺寸                         |
| dialog / popup / overlay / toast                                       | `UDialog` / `UPopup` / `kit-overlay` / `UToast`                                                   | 行为已覆盖                                     |
| wradio / ww-switch / WSwitch                                           | `URadio` / `URadioGroup` / `USwitch`                                                              | 图片单选/开关按语义化重写                      |
| empty                                                                  | `UResult`                                                                                         | 统一空/错误/成功/加载四态，见 5.12             |
| occupying                                                              | `UStack` gap / `UDivider`                                                                         | 不单独建组件                                   |
| load-dialog                                                            | `UDialog` + `USpinner` + `UImage`                                                                 | 保存/二维码属业务，不迁                        |
| loading（旋转器）                                                      | `USpinner`                                                                                        | 缺 point 形态/自定义色，见 5.12                |
| tabs（基础切换）                                                       | `UTabs`                                                                                           | 高级能力见 B1                                  |
| badge                                                                  | `UBadge`                                                                                          | 计数/状态已覆盖；角标/图片徽标待独立包源码确认 |
| lazy-component / wrapper / event-utils / getCompDefaultOptions / style | `defineAsyncComponent` / `UStack`+`UCard` / Vue 3 props / `createImperative` / `@uilo/kit-tokens` | 旧机制替代                                     |
| base-vue-tips                                                          | `UTooltip`                                                                                        | 独立包，无本地源码                             |

### 3.2 应补（迁移目标）

| 优先级 | 能力                                   | 目标包                      | 类型                     | 来源                                                                        |
| ------ | -------------------------------------- | --------------------------- | ------------------------ | --------------------------------------------------------------------------- |
| P1     | Tabs 高级能力                          | `@uilo/kit-tabs`            | 功能补齐                 | base-vue tabs                                                               |
| P1     | Avatar                                 | `@uilo/kit-avatar`          | 新组件                   | base-vue avatar 包                                                          |
| P1     | Steps / Step                           | `@uilo/kit-steps`           | 新组件                   | base-vue Steps                                                              |
| P1     | InputNumber（原 Stepper）              | `@uilo/kit-input-number`    | 新组件（已完成）         | base-vue stepper                                                            |
| P1     | Upload                                 | `@uilo/kit-upload`          | 新组件                   | base-vue file-upload                                                        |
| P1     | Image                                  | `@uilo/kit-image`           | 新组件                   | base-vue WImage                                                             |
| P1     | ImageViewer                            | `@uilo/kit-image-viewer`    | 新组件                   | base-vue ViewImages                                                         |
| P1     | LoadingPage（全屏加载）                | `@uilo/kit-loading-overlay` | 新组件 `ULoadingOverlay` | base-vue LoadingPage                                                        |
| P1     | LoadingToast（居中加载）               | `@uilo/kit-loading-block`   | 新组件 `ULoadingBlock`   | base-vue LoadingToast                                                       |
| P1     | RouterLink（vue-router）               | `@uilo/kit-link`            | 已并入 ULink             | base-vue LocationLink                                                       |
| P1     | Location 核心                          | `@uilo/kit-navigation`      | 前端类库（functions）    | base-vue w-location / through-params（location-replace 方案保留、暂不实现） |
| P1     | i18n 前端运行时（core/vue）            | `@uilo/kit-i18n`            | 拆分迁移（functions）    | 从 `@uilo/i18n` 拆出；服务端/CLI 留 `@uilo/i18n`                            |
| P1     | Sticky / Affix                         | `@uilo/kit-sticky`          | 新组件                   | base-vue sticky-top                                                         |
| P2     | Carousel                               | `@uilo/kit-carousel`        | 新组件                   | base-vue swipe                                                              |
| P2     | Countdown                              | `@uilo/kit-countdown`       | 新组件                   | base-vue countdown                                                          |
| P2     | List / Cell 语义增强                   | `@uilo/kit-list`            | 扩展                     | base-vue cell                                                               |
| P2     | Button / Switch / Spinner / Empty 细节 | 现有包                      | 扩展 props               | base-vue 对应组件                                                           |

### 3.3 明确不迁

| 类别            | 能力                                                                                                                                                                          | 去向                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 平台 / 宿主     | request/httpRequest、user、logger、uaParse、wxSdk、imSdk、imEncryption、player、resourceCenter、base-mall/mallConfig、errorClassify、addAppHeader、baseShare、getWxQr、crypto | `@uilo/shared`（跨端协议/客户端信息）/ `@uilo/sdk`（宿主能力：登录、更新、遥测、context）/ `@uilo/tracker` / 业务应用  |
| 前端工具        | copyText、canvas2image（通用导出部分）、injectScript、externals、envUtils（浏览器/容器识别）                                                                                  | 各自独立包：`@uilo/kit-clipboard` / `@uilo/kit-canvas` / `@uilo/kit-script` / `@uilo/kit-env`；业务 CDN/海报模板归业务 |
| location 三件套 | w-location 核心重写为 `@uilo/kit-navigation`；透传插件内置；四端跳转（location-replace）只保留策略扩展点，暂不实现                                                            | 迁移，见 §5.14                                                                                                         |
| 旧基建          | event-utils、fastclick、flexible、vueRuntimeHelpers、iconFont/wIconfont、numToRem、touch/preventBack mixin、lazy-component、better-scroll                                     | 删除；用 Vue 3/浏览器原生替代；wrapper 的三态编排改由 `UAsyncContent` + `useAsyncAction` 承担（见 §5.15）              |
| 移动端交互      | refresh、scroll、index-list、wall、tabs-bar、touch                                                                                                                            | 业务应用按需实现                                                                                                       |
| 业务组件        | shop-level、commission-tag、live-small-card、red-bag-img、banner-resource、bottom-x、FixedBuoy、share-dialog、hdp、content、callapp                                           | 业务应用                                                                                                               |
| 媒体            | video、player                                                                                                                                                                 | 平台媒体能力或第三方库                                                                                                 |

### 3.4 全量组件逐项判定

> 覆盖 `packages/components` 与 `packages/material` 的全部组件。没有本地源码的独立包在 3.5 单独列出。

| 组件                    | 能力要点                                                                                                 | 判定           | 去向 / 原因                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------- |
| LoadingPage             | 全屏 fixed 加载、`bgColor`、`loadingText`、spinner `size/loadType`、单例、destroy/deactivated 时 closeFn | **P1**         | `ULoadingOverlay`（全屏遮罩 + 滚动锁）                     |
| LoadingToast            | 居中深色加载块、文字、spinner、单例、无遮罩                                                              | **P1**         | `ULoadingBlock`（居中块，不自动消失、不锁滚动）            |
| loading                 | `line/point`、`color`、`size`                                                                            | 已覆盖         | `USpinner`；point/color 见 5.12                            |
| Steps / Step            | `active`/`activeColor`、title/icon 插槽、完成态线条                                                      | **P1**         | `USteps`/`UStep`，补 direction/status/click                |
| stepper                 | 数量步进、min/max/step、disabled                                                                         | 已覆盖         | `UInputNumber`（不单独建 Stepper）                         |
| file-upload             | 图片/视频选择、校验、文件项、SDK 上传入口                                                                | **P1**         | `UUpload`（不内置上传请求）                                |
| ViewImages              | 全屏黑底、swipe 翻页、point/number 指示、保存按钮、水印、微信 preview                                    | **P1（核心）** | `UImageViewer`；保存/水印/微信分支不迁                     |
| WImage                  | 懒加载、aspectFill/aspectFit、宽高 rem、alt                                                              | **P1**         | `UImage`                                                   |
| cell                    | 标题/标签/值/箭头/图标/跳转                                                                              | **P2**         | 扩展 `UList`，不新增 Cell                                  |
| swipe                   | banner 轮播、autoplay、indicators                                                                        | **P2**         | `UCarousel`                                                |
| countdown               | 倒计时、格式化                                                                                           | **P2**         | `UCountdown`                                               |
| tabs                    | sticky、scrollspy、showAll、animated、fillScreen、card/icon、自定义样式                                  | **P1**         | 扩展现有 `UTabs`                                           |
| WSwitch / ww-switch     | `value`、`disabled`、`activeColor`、`inactiveColor`、`size`                                              | 已覆盖         | `USwitch`；颜色只接 token                                  |
| wradio                  | 图片单选/复选                                                                                            | 已覆盖         | `URadio` / `URadioGroup`                                   |
| button                  | `text/icon/loading/customStyle/touchstart`                                                               | 已覆盖         | `UButton`，小 props 见 5.12                                |
| dialog                  | v-model、beforeClose、按钮色、offsetTop                                                                  | 已覆盖         | `UDialog`；颜色/位置不保留任意值                           |
| popup                   | 遮罩、position、过渡、滚动锁、点击遮罩                                                                   | 已覆盖         | `UPopup`                                                   |
| overlay                 | 遮罩层                                                                                                   | 已覆盖         | `UPopup` / `kit-overlay`                                   |
| toast                   | 轻提示、callback、自定义样式                                                                             | 已覆盖         | `UToast`                                                   |
| action-sheet            | 底部动作列表                                                                                             | 已下线         | 用 `UDrawer` 底部抽屉 + 可点击列表实现                     |
| empty                   | loadingStatus、image、buttonText、desc                                                                   | 已覆盖         | `UResult`，按 `status` 统一四态                            |
| load-dialog             | 图片加载、保存、二维码业务                                                                               | 不迁           | Dialog+Image+业务逻辑组合                                  |
| occupying               | 固定高度占位                                                                                             | 不迁           | Stack gap / Divider / 页面布局                             |
| wrapper                 | 异步页面包裹：加载/空/错误三态、统一 loading 与重试入口                                                  | **P1**         | `UAsyncContent`（组件）+ `useAsyncAction`（hooks）         |
| lazy-component          | 异步组件包装                                                                                             | 不迁           | `defineAsyncComponent`                                     |
| better-scroll           | 滚动库封装                                                                                               | 不迁           | 原生滚动 / overlay                                         |
| FixedBuoy               | 可拖拽浮标、安全距离、滚动容器                                                                           | 不迁           | 移动端/业务交互                                            |
| LocationLink            | router push/replace 包装                                                                                 | **P1**         | `ULink` 的 `to`（kit）+ `@uilo/kit-navigation`（导航核心） |
| refresh                 | 下拉刷新                                                                                                 | 不迁           | 移动端交互                                                 |
| scroll                  | 无限滚动                                                                                                 | 不迁           | 移动端交互                                                 |
| index-list              | 索引列表                                                                                                 | 不迁           | 移动端交互                                                 |
| wall                    | 瀑布流                                                                                                   | 不迁           | 移动端/业务                                                |
| share-dialog            | 分享面板                                                                                                 | 不迁           | 业务                                                       |
| shop-level              | 店铺等级                                                                                                 | 不迁           | 业务                                                       |
| video                   | 视频播放                                                                                                 | 不迁           | 平台媒体/第三方                                            |
| hdp / content / callapp | 海报、内容、唤起                                                                                         | 不迁           | 业务/平台                                                  |

### 3.5 独立包（无本地源码）

| 包                                                        | 判定   | 说明                                                                                |
| --------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------- |
| `@wanwu/base-vue-avatar`                                  | **P1** | 迁为 `UAvatar`；本地无源码，按通用头像能力设计                                      |
| `@wanwu/base-vue-badge`                                   | 待核对 | kit `UBadge` 覆盖计数/状态；若旧包是角标/图片徽标，再补 `UAvatar` 角标或 Badge 变体 |
| `@wanwu/bus-vue-input-group`                              | 不迁   | 待源码核对；通用前后缀输入组用 `UInput`+`UFormField` 组合                           |
| `@wanwu/base-vue-tabs-bar`                                | 不迁   | 移动端底部 tab                                                                      |
| `@wanwu/base-vue-banner-resource`                         | 不迁   | 运营位业务                                                                          |
| `@wanwu/base-vue-bottom-x`                                | 不迁   | 底部运营位                                                                          |
| `@wanwu/base-vue-commission-tag`                          | 不迁   | 佣金业务                                                                            |
| `@wanwu/base-vue-live-small-card`                         | 不迁   | 直播业务                                                                            |
| `@wanwu/base-vue-red-bag-img`                             | 不迁   | 红包业务                                                                            |
| `@wanwu/base-vue-tips`                                    | 已覆盖 | `UTooltip`                                                                          |
| `@wanwu/base-sdk-func-call-comp`                          | 已覆盖 | `createImperative` 控制器                                                           |
| `@wanwu/hdp`                                              | 不迁   | 海报业务                                                                            |
| `@wanwu/base-fn` / `base-logger` / `node-resource-center` | 不迁   | 平台工具/埋点/服务端                                                                |

## 4. 迁移批次

| 批次          | 内容                                                             | 依赖                             | 验收                                  |
| ------------- | ---------------------------------------------------------------- | -------------------------------- | ------------------------------------- |
| B0 结构收口   | ButtonGroup 上下文下沉；新子库独立 CI；`.gitmodules` 白名单校验  | 无                               | `pnpm test:rules`、4 个新仓 `pnpm ci` |
| B1 Tabs       | sticky、scrollspy、showAll、animated、fillScreen、card/icon 形态 | B0                               | 现有 `UTabs` 升级，旧示例全绿         |
| B2 基础与导航 | Avatar、Steps、InputNumber、RouterLink                           | B0                               | 4 个新仓 + 文档 + 截图                |
| B3 数据录入   | Upload、Image、ImageViewer、LoadingOverlay/LoadingBlock          | B0、`UPopup`、overlay controller | 4 个新仓 + 文件/图片场景 E2E          |
| B4 交互增强   | Carousel、Countdown、Sticky                                      | B1–B3                            | 3 个新仓 + reduced-motion/键盘        |
| B5 细节补齐   | List/Cell、Button、Switch、Empty                                 | B2–B4                            | 现有包 props 扩展，无新组件           |
| B6 收口       | 文档、演练场、截图、独立 CI、父仓指针                            | 全部                             | 全量门禁 + 56 个组件文档页            |

每批 3–4 个组件，禁止并发跨批次；同一时刻只跑一个组件的 E2E。

## 5. 组件迁移规格

### 5.1 Tabs 高级能力（扩展现有）

- 新增 props：`type: 'line' | 'card' | 'icon'`、`sticky`、`stickyOffset`、`showAll`、`animated`、`fillScreen`、`scrollspy`、`tabAutoWidth`、`duration`。
- `swipeable` 首期不实现、不暴露 prop，避免留下无效 API。
- 新增 slots：`line`、`icon`、`show-all`；事件：`scroll`、`show-all-change`。
- 键盘：左右方向键切换、Home/End、`aria-selected`、`role=tablist/tab/tabpanel`。
- 移动端手势不迁；需要滑动切换时由业务层用 Carousel/手势库组合。
- 验收：sticky 吸顶、超出数量 showAll、滚动导航、减少动画偏好。

### 5.2 Avatar

- Props：`src`、`alt`、`name`、`size: sm/md/lg/number`、`shape: circle/square`、`status?: online/offline/busy`、`fit`。
- 失败回退：首字母/姓名后两字；`alt` 为空时 `aria-hidden`；有 `alt` 时 `role=img`。
- 插槽：默认（自定义内容）、`fallback`、`status`。
- 验收：图片失败、无图、深色、状态点、尺寸。

### 5.3 Steps / Step

- `USteps` props：`active`、`direction: horizontal/vertical`、`status: wait/process/finish/error`、`clickable`、`labelPlacement`。
- 旧 `activeColor` 不保留任意色值，改用 `--uilo-color-action-primary` 或 CSS 变量覆盖。
- `UStep` props：`title`、`description`、`status`、`icon`、`disabled`；支持 `items` 数据模式或子组件模式二选一（默认子组件）。
- a11y：`role=list`，当前项 `aria-current=step`；键盘可聚焦时支持 Enter/Space。
- 验收：状态矩阵、横向/纵向、点击切换、窄屏换行。

### 5.4 InputNumber（合并原 Stepper）

- Props：`modelValue`、`min`、`max`、`step`、`precision`、`disabled`、`readonly`、`size`、`controls`。
- 事件：`update:modelValue`、`change`、`overlimit`；长按连续增减。
- a11y：`role=spinbutton`，`aria-valuemin/max/now`，上下方向键。
- 验收：边界、精度、禁用、键盘、输入非法值回退。

### 5.5 Upload

- Props：`accept`、`multiple`、`maxCount`、`maxSize`、`disabled`、`autoUpload=false`、`fileList`、`drag`。
- 事件：`select`、`remove`、`exceed`、`change`；不内置上传请求，上传函数由调用方提供。
- 插槽：默认触发区、`file` 自定义文件项、`tip`。
- a11y：原生 `input[type=file]` 隐藏但可聚焦，拖拽区键盘可触发。
- 验收：类型/大小/数量拦截、拖拽、键盘、文件列表回显。

### 5.6 Image / ImageViewer

- `UImage`：`src`、`alt`、`fit: cover/contain/fill/none`、`lazy`、`placeholder`、`error`、`preview`；对应旧 `WImage` 的 `lazyLoad`、`mode=aspectFill/aspectFit`、`width/height`、`alt`；加载失败显示占位并保留 alt。
- `UImageViewer`：`images`、`index`、`open`、`zoom`、`rotate`、`indicators: point/number/none`、`closeOnBackdrop`；内部基于 `UCarousel`，复用滚动锁与焦点恢复，支持 `subComponents.carousel` 透传；缩放后拖动平移、默认点击遮罩不关闭。
- 旧 `ViewImages` 的 `currentImg`、全屏黑底、swipe 翻页、point/number 指示迁入；`showSaveBtn`、`watermark`、微信 `previewImage` 分支不迁，分别归业务下载、业务水印、平台能力。
- 键盘：Esc 关闭、左右切换、+/- 缩放；减少动画偏好下禁用过渡。
- 验收：单图/多图、失败、缩放、焦点恢复、移动端 320px 不溢出。

### 5.7 加载展示原子（`@uilo/kit-loading-overlay` / `@uilo/kit-loading-block`）

- 定位：这两个是 `LoadingPage` / `LoadingToast` 的视觉原子，不是 wrapper 容器；wrapper 的容器职责见 §5.15，容器通过 `loading` 插槽决定使用遮罩、加载块或骨架屏。

- 不使用一个组件的 `variant` 切换形态：两者的遮罩、滚动锁、焦点与挂载点语义不同，拆成两个组件，避免 props 组合爆炸。
- `ULoadingOverlay`（旧 `LoadingPage`）：全屏 fixed 遮罩层，`open`、`text`、`spinnerType: line/point`、`spinnerSize`、`background`（旧 `bgColor`）、`delay`、`minDuration`、`mask`；打开时锁 body 滚动（`useScrollLock`）。
- `ULoadingBlock`（旧 `LoadingToast`）：页面居中的深色加载块，`open`、`text`、`spinnerSize`；无遮罩、不锁滚动、不自动消失，必须由调用方关闭。
- 内联加载（按钮 / 列表 / 卡片）继续用 `USpinner` + 文案，不新增第三个 loading 组件。
- 命令式：`showLoadingOverlay(options)`、`showLoadingBlock(options)` 基于 `createImperative` 返回 `{ update, close, destroy }`；旧库的单例语义由调用方 `createImperative({ destroyOnClose: false })` 持有实例，不内置全局单例。
- 旧 `closeFn`（destroy/deactivated 时关闭）由调用方在路由/组件卸载时调用 `close()`，组件同时发 `closed` 事件。
- 延迟显示避免闪烁；最短展示时间避免闪断；关闭后清理 timer。
- a11y：`role="status"`、`aria-live="polite"`；`ULoadingOverlay` 额外以 `aria-busy` 标记被遮挡区域，两者都不抢焦点。
- 验收：两个组件独立渲染与并发调用、延迟/最短时长、关闭清理、全屏滚动锁只作用于 `ULoadingOverlay`。

### 5.8 Sticky

- Props：`offsetTop`、`target`、`zIndex`、`disabled`；事件：`change`。
- 使用 `IntersectionObserver` + `ResizeObserver`，避免 scroll 监听抖动；SSR 下静态渲染。
- 验收：吸顶/释放、容器边界、窗口缩放、嵌套滚动。

### 5.9 Carousel

- Props：`items`、`autoplay`、`interval`、`loop`、`indicators`、`arrows`、`pauseOnHover`。
- 键盘左右切换；`aria-roledescription=carousel`；减少动画偏好时停止自动播放。
- 验收：自动播放、循环、悬停暂停、指示器、键盘、窄屏。

### 5.10 Countdown

- Props：`target`（时间戳/Date）、`format`、`interval=1000`、`autoStart`；事件：`finish`、`change`。
- 使用时间差计算而非累加，避免后台标签页漂移；插槽暴露 `days/hours/minutes/seconds`。
- 验收：跨天、结束、暂停/继续、时区、减少更新频率。

### 5.11 List / Cell 增强

- `ListItem` 扩展：`title`、`value`、`icon`、`arrow`、`href`、`description`、`disabled`、`extra`。
- 插槽：`prefix`、`suffix`、`value`；事件：`select`、`click`。
- 不新增 `UCello`，避免与 List 重复；移动端 cell 语义用 List 组合。

### 5.12 小 props 补齐

- `UButton`：`loadingSize`、`loadingColor`（仅 token/语义值）、`nativeType` 已存在则校验。
- `USwitch`：`onColor`/`offColor` 仅接受 token 变量，不接受任意色值；旧 `size` 数字改为 `sm/md/lg` 档位。
- `USpinner`：补 `variant: line/point`、`color`（仅 token）、`size` 数字/档位；对应旧 `loading` 的 `loadType/color/size`。
- `UResult`：`status`（empty/error/success/loading）、`image`、`actionText`、`action` 事件；图片失败回退状态图标。

### 5.13 RouterLink（基于 vue-router）

- 定位：`ULink` 的路由扩展，不重复实现链接视觉；允许单向依赖 `@uilo/kit-link`。
- 已合并：路由链接能力进入 `@uilo/kit-link` 的 `ULink`（`to` / 激活态 / 守卫 / custom），`@uilo/kit-router-link` 与 `URouterLink` 已下线。
- Props：
  - `to: RouteLocationRaw`（内部路由）；`href?: string`（外部链接回退）；
  - `replace?: boolean`；`target?: '_self' | '_blank'`；`rel?`；
  - `variant?`、`underline?`、`disabled?`；
  - `activeClass?`、`exactActiveClass?`、`ariaCurrentValue?`；
  - `router?: Router`（默认 `useRouter()`，支持多 router/测试注入）；
  - `beforeNavigate?: (to, event) => boolean | Promise<boolean>`（返回 false 阻止导航）；
  - `openExternal?: (url: string, target?: string) => void`（Electron/bridge 打开外部链接）；
  - `custom?: boolean`（renderless，插槽暴露 `href/isActive/isExactActive/navigate`）。
- 行为：
  - 有 `to` → 用 `vue-router` 的 `RouterLink` renderless 模式，内部渲染 `ULink`；
  - 有 `href` → 外部链接，按协议交给 `openExternal` 或默认 `window.open`；
  - 点击先走 `beforeNavigate`，阻止时 `preventDefault`；允许时调用 `navigate`；
  - `disabled` 阻止导航并设置 `aria-disabled`；
  - 路由激活态通过 `activeClass`/`exactActiveClass` 与 `aria-current` 暴露。
- 扩展点：
  - `router` 注入、`beforeNavigate` 异步守卫、`openExternal` 平台适配、`custom` 插槽自定义渲染；
  - 不内置权限判断/埋点，调用方在 `beforeNavigate` 或 `navigate` 事件中组合。
- 依赖：`@uilo/kit-link`；`vue-router@^4.5.0` 作为 peerDependency，未使用路由的应用不安装。
- a11y：保持 `<a>` 语义、焦点环、`aria-current`；禁用时不可键盘激活。
- 验收：内部跳转、`replace`、active/exactActive、异步守卫阻止、外部链接 hook、禁用、键盘、注入 router、320px 不溢出。

### 5.14 Location（`@uilo/kit-navigation`）

- 定位：base-vue `w-location` + `location-plugin-through-params` 的 Vue 3 / TS 全量重写；`location-replace` 四端跳转**方案保留、暂不实现**，只落策略扩展点。
- 与 `ULink` 的关系：`ULink` 的 `beforeNavigate` / `to` 与 location 的插件管道、跳转策略一一对应；`openExternal` 统一由 location 配置；两层各自独立、不互相依赖。
- 仓库：独立仓 `UiloOrg/kit-navigation`，包 `@uilo/kit-navigation`，路径 `packages/kit/packages/functions/navigation`；规则挂三件套 submodule。
- 依赖：`vue`（peer，仅 provide/useLocation 需要）；**核心零 vue-router 依赖**（路由是策略之一，`createRouterStrategy({ router })` 显式接入，类型用 duck-type `RouterLike`）；不依赖 ua/hdp/wxSdk/resource-center/callapp。

#### 5.14.1 核心 API（对齐 w-location 全量）

| 旧 API                                                                           | 新 API                                                                                            |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `wLocation.push(path, { isTrottle })`                                            | `location.push(to, { throttle?: number \| false })`，默认 300ms                                   |
| `wLocation.replace(path, options)`                                               | `location.replace(to, options)`                                                                   |
| `go(n)` / `back()` / `forward()`                                                 | 同名，router 存在走 router，否则走 history                                                        |
| `pushState(url, state)` / `replaceState(url)`                                    | 同名；保留 sessionStorage 去重 + popstate 清理                                                    |
| `use(plugin)`                                                                    | `location.use(plugin)`                                                                            |
| `beforeNavigate(fn)`                                                             | `location.beforeNavigate(fn)`；新增 `offBeforeNavigate(fn)`                                       |
| `setConfig({router,timeKey,historyKey,errorCallback,whiteOriginReg,catBaseReg})` | `createLocation(options)` / `location.setConfig(partial)`                                         |
| `install(Vue, options)` → `Vue.prototype.$location`                              | `app.provide(LOCATION_KEY, location)` + `app.config.globalProperties.$location` + `useLocation()` |
| 插件 `(to, from, prevent, eventCenter, options, method)`                         | `(to, from, ctx)`；`ctx.prevent(reason, { throw })`、`ctx.event`                                  |
| 默认给 URL 加时间戳 `timeKey`                                                    | 默认加，`options.keepState` 跳过；key 可配                                                        |
| body 上默认劫持全部 `<a>`                                                        | **默认关闭**；`attachLinkHijack(root, { ignoreAttribute })` 显式开启，推荐用 `ULink`              |

- `resolve(to)`（旧 `pathMaker`）：字符串/对象 → `{ path, query, hash, origin, base, name?, params? }`；外链按 `whiteOriginReg` 归一 origin、按 `catBaseReg` 截 base；内部路径无 origin 时补 `router.history.base` 与当前 origin。
- 跳转分流（旧 `jump`）：策略数组逐个 `match`，第一个命中者执行；默认仅 `externalStrategy`（外部 → `location.href/replace`，可注入 `openExternal` 适配 Electron/bridge）；用 router 时显式组装 `createRouterStrategy({ router })`，同源同 base 或按 `name` → `router.push/replace`。
- `go/back/forward`：默认 `history.go`；`historyDriver` 注入 router 等执行端。
- 实例 `base`：内部路径归属判定与外链 base 截取的对照值（旧库从 `router.history.base` 读，现改为实例配置，核心不碰 router）。
- `errorCallback` → `onError(fn)`（可叠加多个），`prevent` 错误统一带 `type: 'prevent'`。

#### 5.14.2 透传插件（内置，对齐 through-params）

- `createThroughParamsPlugin(options)`：默认白名单（token、inviteCode、__env、shareUserId 等），跳转时把 `from` 的白名单参数合并进 `to.query`。
- 配套工具：`getThroughParams()` / `addThroughParams(key)` / `removeThroughParams(keys)` / `getRouteQuery(to, from)` / `getRouteLocation(url, params)`。
- 旧 `inviteCode` 数组取首个的特例，泛化为插件配置 `firstOnly: string[]`。

#### 5.14.3 location-replace：方案保留，暂不实现

- 只在包内落类型与扩展点，不实现规则表、ua 判断、hdp、wxSdk、callapp：
  - `interface NavigationStrategy { match(to, ctx): boolean; navigate(to, ctx): Promise<void> }`；
  - `interface NavigationRule { match(to, ctx): boolean; rewrite?(to, ctx): ResolvedLocation; prevent?: PreventReason }`；
  - `createRuleRouter({ rules, loader? })` 设计稿：规则支持本地数组与远程 loader（带缓存与失败回退）、版本区间谓词、query 映射（`queryRule`/`queryValueMap`）——**接口保留，函数体只抛“未实现”占位或暂不导出**。
- 将来对应平台需要时：桌面 deep-link / App bridge / 小程序导航由平台包或业务注入策略与规则，不改核心。

#### 5.14.4 验收

- 单测：resolve（字符串/对象/外链/base/timeKey）、插件链顺序与 prevent（同步/异步/throw）、节流开关、pushState 去重与 popstate 清理、策略分流（router 命中/外部/注入策略/target=_blank）、透传合并、beforeNavigate 添加与解绑、a 劫持显式开关；当前 34 项已通过。
- 迁移对照：§5.14.1 表全量覆盖；旧业务里的 `$location.push/replace` 通过 `globalProperties.$location` 无缝可用。
- 文档：包内 README + 类型 TSDoc（中文唯一源），示例覆盖 router / 外链 / 插件 / 劫持四场景。

### 5.15 AsyncContent / useAsyncAction（旧 wrapper）

- 拆分原则：旧 `wrapper` 不是 `LoadingPage` 的新实现，而是**三态编排 + 点击异步动作**，按职责拆成组件与 hooks 两个独立子库。
- `UAsyncContent`（旧 `WrapperPage` / `WrapperLoadComp`，包 `@uilo/kit-async-content`，分类 `feedback`）：
  - Props：`action: () => Promise<T>`（主接口）、`mode: 'page' | 'block'`（仅决定默认加载呈现：page 用 `ULoadingOverlay` 全屏遮罩，block 用 `ULoadingBlock` 页面居中无遮罩；提供 `loading` 插槽时优先使用插槽，可传骨架屏等）、`errorTitle`、`errorText`、`errorButtonText`、`errorImage`、`autoLoad=true`、`refreshOnActivated=false`；
  - 状态：`idle | loading | success | error`；`error` 默认渲染 `UResult status="error"` + 重试入口；
  - 插槽：默认（成功内容）、`loading`、`error`（自定义错误态）；
  - 事件：`success(payload)`、`error(error)`、`retry`；暴露 `reload()` 与只读 `status`；
  - `refreshOnActivated` 只在 `keep-alive` 恢复且非 loading 时重跑 `action`。
- `useAsyncAction`（旧 `WrapperClick`，包 `@uilo/kit-use-async-action`，路径 `packages/hooks/use-async-action`）：
  - `const { loading, run } = useAsyncAction(action, { block?: boolean, onError? })`；`loading` 期间重复调用直接忽略，`finally` 复位；
  - 不内置全局 toast / loading 单例：错误交给 `onError` 或调用方处理，需要块级加载时由调用方接 `ULoadingBlock`。
- 明确不迁（归业务或平台）：`pageTitle` / `pageShareObj`（document.title 与分享）、`pageBgColor`、`safeAreaSize`；页面层负责这些副作用，`UAsyncContent` 只做内容三态。
- 验收：三态切换与重试、`autoLoad=false` 手动触发、`keep-alive` 刷新、结构化错误文案、`useAsyncAction` 并发去重与异常复位。

## 6. 非组件迁移

| base-vue                                                               | 去向                                                                  | 处理              |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------- |
| request / httpRequest                                                  | `@uilo/shared` ApiClient                                              | 不迁 kit          |
| logger / mallLogger                                                    | `@uilo/tracker`                                                       | 不迁 kit          |
| user / 登录态 / tokenManager（宿主侧）                                 | `@uilo/sdk` 或 launcher 主进程 `safeStorage`                          | 不迁 kit          |
| envUtils（纯环境判断，如 isServer/isElectron）                         | `@uilo/shared`（跨端无 DOM 部分）                                     | 不迁 kit          |
| location*                                                              | `@uilo/kit-navigation`（已完成，见 §5.14）                            | 已迁移            |
| wxSdk / imSdk / imEncryption / player / resourceCenter                 | `@uilo/sdk` / 业务应用                                                | 不迁 kit          |
| copyText                                                               | `@uilo/kit-clipboard`（独立仓；Clipboard API + execCommand fallback） | 迁 kit            |
| canvas2image（通用导出部分）                                           | `@uilo/kit-canvas`（独立仓；图片源与 CDN 由调用方注入）               | 迁 kit            |
| injectScript / externals                                               | `@uilo/kit-script`（独立仓；动态注入/外部资源）                       | 迁 kit            |
| envUtils（浏览器/容器识别部分）                                        | `@uilo/kit-env`（独立仓）                                             | 迁 kit            |
| canvas2image（业务海报/CDN 部分）                                      | 业务应用                                                              | 不迁 kit          |
| transUtils                                                             | `@uilo/tracker`（scene_id / trace_id / trace_info 追踪字段过滤）      | 不迁 kit          |
| errorClassify / addAppHeader / baseShare / getWxQr                     | 业务应用或平台                                                        | 不迁 kit          |
| scrollUtils                                                            | `@uilo/kit-overlay` 只保留 scroll lock；其他滚动工具按需进业务        | 部分迁            |
| directives lazyload / log                                              | 原生 `loading=lazy` + IntersectionObserver / tracker                  | 不迁 kit          |
| mixins / filters / iconFont / fastclick / flexible / vueRuntimeHelpers | 删除                                                                  | 用 Vue 3/原生替代 |
| getCompDefaultOptions / style                                          | 已由 `createImperative` 与 tokens 覆盖                                | 已完成            |
| wrapper（WrapperPage / WrapperLoadComp）                               | `@uilo/kit-async-content`（`UAsyncContent`，见 §5.15）                | 迁 kit            |
| WrapperClick                                                           | `@uilo/kit-use-async-action`（`useAsyncAction`，见 §5.15）            | 迁 kit            |

## 7. 独立仓落地流程

每个迁移项按 §27.3 执行：

1. 建 `UiloOrg/kit-<name>`，初始提交含源码、示例、测试、`AGENTS.md`、3 个规则 submodule、`pnpm-lock.yaml`。
2. 父仓 `git submodule add` 到 `packages/<category>/<name>`。
3. 更新父仓 `package.json`、`src/index.ts`、`.gitmodules`。
4. `pnpm docs:gen` 生成文档、sidebar、演练场、README。
5. 新仓 `pnpm ci`；父仓 `pnpm components:build`、`components:test`、`docs:build`。
6. 提交推送子仓，再更新父仓指针。

命名与路径固定：`packages/<category>/<name>` / `UiloOrg/kit-<name>` / `@uilo/kit-<name>` / `U<Name>` / `u-<name>` / `/components/<name>`。

## 8. 验收矩阵

每个组件必须逐项通过：

| 维度   | 要求                                                                                  | 证据            |
| ------ | ------------------------------------------------------------------------------------- | --------------- |
| API    | props / emits / slots 有 TSDoc、i18n、文档表格                                        | 文档页          |
| 状态   | default / hover / focus / active / disabled / loading / error / dark / reduced-motion | 单元测试 + 截图 |
| a11y   | 角色、名称、键盘、焦点顺序、焦点恢复                                                  | 测试断言        |
| 响应式 | 320 / 768 / 1440 无横向溢出                                                           | E2E 度量        |
| 测试   | 单测覆盖主要分支；E2E 入口→过程→结果                                                  | 报告路径        |
| 独立仓 | `pnpm ci` 通过；lockfile 非 workspace                                                 | CI 日志         |
| 父仓   | `components:build`、`components:test`、`docs:build`、`test:rules`、`test:repo`        | 命令输出        |
| 依赖   | 不依赖其他业务组件；只依赖 commons/hooks/popup                                        | 代码检查        |

截图按项目规则：统一视口与高亮、一图一要点、入口/过程/结果三张，输出到 `packages/kit/docs/screenshots/docs-site/`。

## 9. 风险与决策

| 风险                       | 决策                                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| Tabs 功能面过大            | 先迁 sticky/showAll/animated/scrollspy；滑动切换不进 kit                                        |
| Upload 网络行为差异        | 组件不内置上传，只负责选择/校验/列表，上传由调用方注入                                          |
| ImageViewer 手势与桌面冲突 | 已支持缩放/旋转/捏合/平移/键盘；缩放后拖动只平移不切图，默认点击遮罩不关闭                      |
| Loading 并发与单例         | `ULoadingOverlay` / `ULoadingBlock` 每次调用独立实例；`showLoading*()` 返回句柄，不维护全局单例 |
| 自定义颜色破坏 token       | Button/Switch 只接受语义 token，不接受任意色值                                                  |
| Sticky/Countdown 性能      | 用 Observer + 时间差计算，避免 scroll 监听与累加漂移                                            |
| 组件间依赖                 | 共享上下文/逻辑一律下沉 commons；ButtonGroup 待收口                                             |

## 10. 进度清单

- [x] 56 个组件 + 5 个 commons + 3 个 hooks + 6 个 functions 已完成，组件文档默认英文、`subComponents` 与组件国际化检查已接入。
- [x] IconButton/ActionSheet/USidebar 删除；Icon/ButtonGroup/Popup/Avatar/Steps/InputNumber 子库建立并发布；RouterLink 并入 ULink。
- [x] B0：`BUTTON_GROUP_KEY` 与 `ButtonGroupContext` 已下沉 `@uilo/kit-config`（`Symbol.for` 跨实例一致），button-group 不再运行时依赖 button；`.gitmodules` 白名单校验完成；新子库独立 ci 由本机 packages 脚本覆盖。
- [x] B1：Tabs 高级能力（line/card/icon、sticky、showAll、animated、fillScreen、tabAutoWidth、scrollspy、键盘与 a11y）。
- [x] B2：Avatar、Steps、InputNumber（独立仓 + README + E2E + 文档站截图）；RouterLink 并入 ULink。
- [x] B3-1：Upload（`@uilo/kit-upload`，10 项浏览器测试 + E2E + README，已发布 0.1.1）。
- [x] B3-2：Image（`@uilo/kit-image`，8 项测试 + E2E + README，已发布 0.1.1）。
- [x] B3-3：ImageViewer（`@uilo/kit-image-viewer`，6 项测试 + E2E，已发布 0.1.1）。
- [x] B3-4：`ULoadingOverlay` / `ULoadingBlock` 拆为两个独立包（`@uilo/kit-loading-overlay` / `@uilo/kit-loading-block`，各自测试 + E2E + 命令式 API，已发布 0.1.1）。
- [x] BL0：`@uilo/kit-navigation` 核心仓 + 透传插件（34 项测试 + README 场景说明）；location-replace 仅保留策略接口。
- [x] B4：Carousel（6 项）、Countdown（5 项）、Sticky（3 项），各自独立仓 + E2E，已发布 0.1.1。
- [x] B5：List/Cell（title/value/icon/arrow/href/extra + 插槽/事件）、Button（loadingSize/loadingColor）、Switch（lg/onColor/offColor）、Spinner（line/point、token 色、像素尺寸）、Empty（loading/image/actionText/onAction）。
- [x] B6：56 个组件中英文文档与演练场、docs:build、父仓指针；本机门禁 `ci:local`、`test:sub-components`、`test:i18n`、`repo-check` 0 错误、`test:rules` 通过。

## 12. 响应式方案（替代 rem）

**结论**：不再使用 `flexible.js` + 动态根字号 + rem 的运行时缩放方案；改用 **token + clamp/min/max + 容器查询 + 媒体查询 + 视口单位 + 安全区**。rem 只保留给字号（尊重用户字体设置），不用于整体布局缩放。

### 12.1 分层策略

| 层级       | 方案                                                                               |
| ---------- | ---------------------------------------------------------------------------------- |
| 页面断点   | `@media (min-width: 640px / 768px / 1024px / 1280px / 1536px)`，只做页面级布局切换 |
| 组件自适应 | `container-type: inline-size` + `@container`，组件按自身宽度变形，不依赖视口       |
| 流体尺寸   | 仅页面级 padding/gap 与展示型字号用 `clamp(min, preferred, max)`；必须有上下限     |
| 全屏高度   | `100dvh` / `100svh`，避免移动端 `100vh` 地址栏问题                                 |
| 安全区     | `env(safe-area-inset-top/right/bottom/left)`，配合 `viewport-fit=cover`            |
| 宽高约束   | `min()/max()`、`aspect-ratio`、`object-fit`、`srcset/sizes`                        |
| 间距/圆角  | 只消费 `--uilo-*` token；断点内覆盖 token，而不是逐个组件改 px                     |

### 12.2 推荐写法

```css
:root {
  --uilo-font-size-14: 0.875rem;
  --uilo-space-4: 16px;
  --uilo-page-max: 1440px;
}

/* 页面容器：不写死宽度 */
.page {
  width: min(100% - 2 * var(--uilo-space-4), var(--uilo-page-max));
  margin-inline: auto;
  padding-block: clamp(var(--uilo-space-4), 4vw, var(--uilo-space-8));
}

/* 组件按容器宽度变形 */
.card {
  container-type: inline-size;
}

@container (width < 360px) {
  .card__actions {
    flex-direction: column;
  }
}

/* 全屏与安全区 */
.sheet {
  min-height: 100dvh;
  padding-block-end: max(var(--uilo-space-4), env(safe-area-inset-bottom));
}

/* 字号：rem + clamp，不用纯 vw */
.title {
  font-size: clamp(1rem, 0.9rem + 0.5vw, 1.375rem);
}
```

### 12.3 rem 迁移规则

1. 根字号不写死：用 `font-size: 100%` 继承浏览器默认字号；字号 token 用 rem 跟随用户字体设置，布局 token 用 px 不随根字号变化。
2. 布局尺寸从 rem 改为 px token 或 `clamp()`；字号 token 用 rem 或 `clamp()`。
3. 750 设计稿的纯移动 H5：在该应用的构建层用 `postcss-px-to-viewport`（`viewportWidth: 750`）转 vw；kit 本身不内置这种缩放，避免桌面端被误转。
4. 需要按设计宽度等比缩放的页面，用 `min(100%, <design-width>px)` + `clamp()`，不要用整体 `transform: scale()`。
5. 1px 边框保持 `1px` + 颜色 token，不用 rem 小数模拟。

### 12.4 禁止项

- 禁止 `flexible.js` / 运行时动态根字号 / `document.documentElement.style.fontSize`。
- 禁止写死 `html { font-size: 16px }` 覆盖用户默认字号；用 `100%`。
- 禁止在触屏把 `--uilo-unit` 改为 rem 做整体布局缩放；布局用 px token。
- 禁止用 `vw` 单独设置字号（大屏会失控）；必须 `clamp` 上下限。
- 禁止固定 `750px` 宽度或固定 `.container { width: 750px }`。
- 禁止移动端 `height: 100vh`；用 `100dvh`/`100svh`。
- 禁止用 `transform: scale()` 做整页适配。
- 禁止组件内部硬编码断点数值；断点由 `@uilo/kit-tokens` 文档常量与 Stylelint 白名单统一。

### 12.5 Electron / 桌面

桌面 Launcher/Admin 不采用流体缩放：固定 token + 容器查询 + 页面断点即可；只有大屏留白用 `min()/max()`，避免字体随窗口无限放大。

### 12.6 验收

- 320 / 375 / 390 / 768 / 1024 / 1440 视口无横向溢出。
- 组件在不同容器宽度（240 / 320 / 480 / 640）下按容器查询变形。
- 根字号 16 / 20 / 24 与浏览器 200% 缩放、400% reflow 下内容不丢失、不重叠。
- `100dvh` 页面在移动端地址栏伸缩时不跳动。
- 安全区在 iPhone 刘海/底部手势区不被遮挡。
- 字号 200% 或用户字体放大时布局不重叠。

## 11. 相关文档

- 架构与子库归档：`docs/reference/architecture/overview.md` §27
- 执行计划：`docs/records/execution-plan.md` M9
- 组件规范：`docs/agents/frontend/component.md`
- 样式规范：`docs/agents/frontend/style.md`
- 文档与示例：`docs/agents/frontend/component-docs.md`
- 测试纪律：`docs/agents/testing/discipline.md`
