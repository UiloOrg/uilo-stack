# 真实演示录屏素材

> 原始真实录屏素材已丢失，以下为从文档站首页成片截取的真实 Kilo Code 会话段（2026-12-29）。
> 原始素材保留策略：mp4 本地保留（`docs/marketing/assets/.gitignore` 忽略 `*.mp4`），本说明与 poster 入库。

## 来源

- 成片：`packages/cli/docs/public/demos/uilo-agents-md-demo-zh-CN.mp4`（115.43s）
- 成片：`packages/cli/docs/public/demos/uilo-agents-md-demo-en-US.mp4`（95.11s）
- 场景边界（`ffmpeg select=gt(scene,0.06)` + 逐秒色彩特征）：中文动画 0–65.43s → 真实录屏 65.43–107.1s → outro 107.1s–；英文动画 0–58.73s → 真实录屏 58.73–88.2s → outro 88.2s–。

## 产物（`docs/marketing/assets/sources/`）

| 文件                                                            | 说明                                                                                                          |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `real-demo-zh-raw.mp4`                                          | 中文原始截取：65.5–107.0s，41.5s，1440×896@30fps，H.264 CRF16 + AAC 48kHz 立体声（含原解说音轨）              |
| `real-demo-en-raw.mp4`                                          | 英文原始截取：58.8–88.1s，29.3s，同上                                                                         |
| `real-demo-zh-safe.mp4`                                         | 中文安全区版：画面缩至 1296×806 居中，左右各 72px、上下各 45px（约 5%）安全边距，深色背景 `#0b1220`，其余同上 |
| `real-demo-en-safe.mp4`                                         | 英文安全区版                                                                                                  |
| `real-demo-zh-safe.poster.jpg` / `real-demo-en-safe.poster.jpg` | 安全区版关键帧                                                                                                |

## 重新截取命令

```bash
# 中文原始
ffmpeg -y -ss 65.5 -to 107.0 -i packages/cli/docs/public/demos/uilo-agents-md-demo-zh-CN.mp4 \
  -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -movflags +faststart docs/marketing/assets/sources/real-demo-zh-raw.mp4
# 中文安全区（英文改时间区间 58.8–88.1 与 en-US 源文件）
ffmpeg -y -ss 65.5 -to 107.0 -i packages/cli/docs/public/demos/uilo-agents-md-demo-zh-CN.mp4 \
  -vf "scale=1296:806:flags=lanczos,pad=1440:896:72:45:color=0x0b1220" \
  -r 30 -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -movflags +faststart docs/marketing/assets/sources/real-demo-zh-safe.mp4
```

## 后续重录

需要全新真实会话时按 `.kilo/skills/homepage-demo-video/SKILL.md` 的隔离 VS Code / Kilo Code 流程录制；原始录屏帧、`manifest.json`、编码后的 raw 与安全区版都要归档到本目录，不得只留成片或删除源素材。
