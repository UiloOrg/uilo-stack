# 短视频素材归档

所有推广内容的原始素材都要保留：

- **版本化脚本/口播/分镜**：每个版本一个 `vXX-zh.md`（口播全文、画面文案、封面、生成命令、发布文案）。当前生成器 `tools/short_video_anim.mjs` 的 `scenes` 对应最新版；**修改 scenes 前必须先把上一版归档为 `vXX-zh.md`**。
- **成片 mp4**：`assets/uilo-agents-md-short-zh*.mp4` 本地全部保留（不入库，`.gitignore` 忽略 `*.mp4`）；`v1`–`v13` 历史成片仍在本地 `assets/`。
- **封面/信息图源**：`assets/generate.mjs` 生成；所有 PNG 入库（同一系列版式只改文案，不手改 PNG）。
- **录屏/演示源**：`packages/cli/docs/public/demos/uilo-agents-md-demo-zh-CN.mp4`（+ `en-US`）与 `poster.jpg`（入库）。真实演示录屏的原始素材已丢失，已从首页成片截取真实 Kilo Code 会话段作为推广素材：`../assets/sources/real-demo-{zh,en}-{raw,safe}.mp4`（本地保留，`raw`=原始截取，`safe`=四周约 5% 安全区版），说明与重新截取命令见 `../assets/sources/README.md`。
- **TTS 音频**：Edge TTS 临时合成，不单独保存；旁白文案在 `vXX-zh.md`，可用命令重建。音轨可从成片 mp4 提取（本地保留）。
- **已发布文章**：`../published/juejin-0X.md`、`../published/devto-0X.md`；社交平台发布文案见 `../published/social-copies.md`。

## 版本索引

| 版本   | 状态                       | 说明                                                                             |
| ------ | -------------------------- | -------------------------------------------------------------------------------- |
| v1–v10 | 历史归档（仅成片本地保留） | 早期试制；脚本随迭代被覆盖，成片在 `assets/`                                     |
| v11    | 已发布（旧版本）           | 1 分钟版；曾用于 B站首稿（B站封面 `cover-bili-v11.png`）                         |
| v12    | 已发布（旧版本）           | 首 3 秒钩子「500 行 AGENTS.md 让 Agent 直接装瞎？」；有 `-safe` 安全区重排版     |
| v13    | 已发布后替换               | 首句「Claude Code 老失忆？…」；画面/文案含外链，已被 v14 替代（抖音旧 v13 已删） |
| v14    | 当前发布版                 | 首句「我把 500 行规则塞给 AI，它只看了前 3 行？！」；无外链；28.69s              |
