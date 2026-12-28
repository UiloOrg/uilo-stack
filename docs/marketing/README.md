# Uilo 推广工作区

本目录存放 CLI / Kit 文档站与 `@uilo/cli-agents-md` 的长期推广规划、内容素材与渠道说明。
推广纪律见项目规则 `docs/agents.project/promotion.md`；本机手机、账号、登录状态、代理与实名等本机专属信息一律放在本机规则 `docs/agents.local/`（`promotion-env.md`、`credentials-registry.md`、`promotion-status.md`，不入库）。

| 文件 / 目录                                          | 内容                                                                           |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| [research.md](./research.md)                         | 竞品与同类内容热度分析（HN / GitHub / 掘金 / V2EX / 抖音）、爆款原因、内容模型 |
| [plan.md](./plan.md)                                 | 定位、目标指标、内容支柱、渠道矩阵、12 周路线图、物料与分工                    |
| [channels.md](./channels.md)                         | 渠道矩阵、发布流程、发布前检查与周报模板（通用，不含账号/本机信息）            |
| [playbook.md](./playbook.md)                         | 抖音复盘、流量优化与下一版内容模板                                             |
| [content/01-launch-zh.md](./content/01-launch-zh.md) | 首批中文文案（长文 / V2EX / 小红书 / 视频 / 微博）                             |
| [content/01-launch-en.md](./content/01-launch-en.md) | 首批英文文案（HN / X thread / Reddit / Dev.to / YouTube）                      |
| [assets/](./assets/)                                 | 信息图与竖屏封面（PNG 入库）；竖屏视频与封面源由脚本生成、不入库               |
| [tools/pc.mjs](./tools/pc.mjs)                       | PC 端推广浏览器助手（独立 Chrome profile，headless，不碰用户浏览器）           |

## 入库范围

- 入库：`README.md`、`research.md`、`plan.md`、`channels.md`、`playbook.md`、`content/*.md`、`assets/*.png`、`assets/generate.mjs`、`tools/pc.mjs`。
- 不入库：`assets/*.mp4`（竖屏视频可由下方 ffmpeg 命令从已入库 demo 重建）；`poster` 直接使用 `packages/cli/docs/public/demos/uilo-agents-md-demo-{zh-CN,en-US}.poster.jpg`。
- 本机专属信息（手机号、账号 ID、绑定关系、登录态、设备、代理、实名、进度状态）只在 `docs/agents.local/`，不入库、不写进本目录。

## 素材生成

```bash
node docs/marketing/assets/generate.mjs
```

依赖本机 Google Chrome headless 与系统中文字体；产物：`three-tier-model.png`、`before-after.png`、`comparison.png`、`cover-vertical.png`、`avatar-uilo.png`。

竖屏演示视频（9:16，复用官网中文 demo，背景模糊）：

```bash
ffmpeg -y -i packages/cli/docs/public/demos/uilo-agents-md-demo-zh-CN.mp4 \
  -filter_complex "[0:v]split[bg][fg];[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:5,eq=brightness=-0.22[bg2];[fg]scale=1080:-2[fg2];[bg2][fg2]overlay=(W-w)/2:(H-h)/2:shortest=1,format=yuv420p[v]" \
  -map "[v]" -map 0:a -c:v libx264 -crf 22 -preset veryfast -r 30 -c:a aac -b:a 128k -movflags +faststart \
  docs/marketing/assets/uilo-agents-md-vertical-zh.mp4
```

## 当前基线（2026-12-28）

- GitHub：`cli-agents-md` stars 0；npm `@uilo/cli-agents-md` 月下载 383。
- 素材：官网 demo 视频（中 / 英，1440×896）、`poster.jpg`、`og-image.png` 已就绪。
