---
name: homepage-demo-video
description: 制作或更新 CLI 文档站首页的 uilo-agents-md / uilo-press 中英文演示视频时使用。覆盖说明动画与真实隔离 VS Code/Kilo Code 录屏合成、中英文规则夹具、自然神经语音解说与音效、无字幕输出及首页验收。
---

# CLI 首页演示视频制作

## 资源脚本（`scripts/`）

实际录制与剪辑的可执行脚本随 skill 保存，不要只把步骤留在对话里：

| 文件                         | 用途                                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------------------- |
| `prepare-isolated-vscode.sh` | 复制认证/模型配置到临时 HOME、挂扩展链接、写隔离 profile 设置并启动 VS Code                           |
| `cdp.cjs`                    | 直接 CDP WebSocket 的 eval/key/type/click/wait/screenshot 控制工具                                    |
| `record-session.cjs`         | 自动输入提示并录制真实 Kilo Code 会话帧与 `manifest.json`（可见 screencast / 隐藏窗口截图轮询双模式） |
| `encode-frames.cjs`          | 将 `manifest.json` + JPEG 帧叠成 30fps H.264 原始录屏                                                 |
| `edge-tts-ipv4.py`           | 强制 IPv4 的 Edge 神经语音生成（支持超时/重试）                                                       |
| `trim-static-silence.cjs`    | 迭代裁剪“画面静止且无语音”的成片区间，保留语音与动作                                                  |

典型顺序：

```bash
bash .kilo/skills/homepage-demo-video/scripts/prepare-isolated-vscode.sh en /path/to/demo-project
CDP_PORT=39333 node .kilo/skills/homepage-demo-video/scripts/cdp.cjs eval "document.title"
CDP_PORT=39333 CDP_TARGET=webview node .kilo/skills/homepage-demo-video/scripts/cdp.cjs click ".session-new-button"
CDP_PORT=39333 node .kilo/skills/homepage-demo-video/scripts/record-session.cjs en /tmp/raw-en
node .kilo/skills/homepage-demo-video/scripts/encode-frames.cjs /tmp/raw-en
node .kilo/skills/homepage-demo-video/scripts/trim-static-silence.cjs /path/to/input-dir /path/to/trimmed-dir 3
```

## 输出目标

在 `packages/cli/docs/public/demos/` 交付四组素材（等价于一次视觉与音频同步更新）：

- `uilo-agents-md-demo-zh-CN.mp4` / `.poster.jpg`
- `uilo-agents-md-demo-en-US.mp4` / `.poster.jpg`
- `uilo-press-demo-zh-CN.mp4` / `.poster.jpg`
- `uilo-press-demo-en-US.mp4` / `.poster.jpg`

要求：1440×896、30fps、H.264 yuv420p + AAC stereo 48kHz、无字幕轨/不烧录字幕；中文视频中文解说、英文视频英文解说；解说使用自然神经语音，配轻背景氛围与转场/收尾音效。

Agents 视频必须是**完整说明动画 + 真实隔离 VS Code / Kilo Code 会话录屏 + 原结尾动画**，不得用纯动画替代真实录屏，也不得删掉说明动画。Press 视频保留原说明动画画面，用自然解说重做音轨。

## 1. 隔离 VS Code 实例

临时工作区放在 `/tmp` 下，不写正式客户端数据、不启动用户正在使用的 VS Code，不读写真实项目。

- 使用已安装的 `kilocode.kilo-code-*` 扩展、`zhuangtongfa.material-theme-*`（One Dark Pro）与 `ms-ceintl.vscode-language-pack-zh-hans-*`；通过临时 `--extensions-dir` 放这三个扩展的符号链接。
- 中/英文各用独立 `home-zh` / `home-en` 与 `vscode-zh` / `vscode-en`。
- 只把 `auth.json`、`account.json`、`kilo.jsonc`、`model.json`、`vscode-model.json` 复制进临时 HOME，保留权限 600；不复制真实 `kilo.db` 等会话历史。
- 启动必须加 `--use-mock-keychain`；缺少它会卡在 macOS Keychain 授权导致 CDP 无响应。用 `env -i HOME=... TMPDIR=... PATH=...` 启动并指定 `--user-data-dir`、`--extensions-dir`、`--remote-debugging-port`、`--locale=en|zh-cn`、`--disable-workspace-trust`。
- 使用直接 CDP WebSocket（`/json/list`）；不要 `bringToFront`，不要用 Playwright 对 Electron workbench 做 `browser.close()`。在目标页执行 `Emulation.setDeviceMetricsOverride` 固定录制视口为 1440×896。

### 目标布局与设置

隔离 profile 的 `User/settings.json` 至少包含：

```json
{
  "workbench.colorTheme": "One Dark Pro",
  "workbench.activityBar.location": "hidden",
  "workbench.secondarySideBar.defaultVisibility": "maximized",
  "workbench.secondarySideBar.forceMaximized": true,
  "workbench.startupEditor": "none",
  "workbench.tips.enabled": false,
  "notifications.doNotDisturbMode": true,
  "security.workspace.trust.enabled": false,
  "security.workspace.trust.startupPrompt": "never",
  "editor.accessibilitySupport": "off",
  "kilo-code.new.language": "zh"
}
```

英文 profile 把 `kilo-code.new.language` 设为 `en`，启动参数用 `--locale=en`；中文用 `zh` + `--locale=zh-cn`。

把 Kilo Code 移到辅助侧边栏的顺序：

1. 临时显示活动栏，激活 Kilo Code 视图。
2. 命令面板执行 `View: Move View`，选 `Kilo Code`，目标选 `New Secondary Side Bar Entry`。
3. 执行 `View: Toggle Maximized Secondary Side Bar`。
4. 隐藏活动栏并保留辅助侧边栏最大化。

首次运行选择 `HIGH AUTONOMY`，等待模型 `DeepSeek V4.1 Flash 1017` 出现在输入区。录制前关闭所有 toast/连接提示；若窗口被系统隐藏，读取 `document.visibilityState === 'hidden'` 后改用截图轮询（见第 3 步）。

## 2. 双语演示项目与真实会话

中英文夹具结构一致，只改语言：

- 中文规则：复制仓库 `docs/agents/{api,core,desktop,frontend,identity,release,security,testing,workspace}` 到项目 `docs/agents/`。
- 英文规则：使用英文翻译版公共规则，并把正文、标题、文件名/路径（如 `core/rules-system.md`、`testing/pre-release-testing-requirements.md`）、AGENTS 模板文字都切换为英文，不能只翻正文而保留中文路径/模板。
- 写 `AGENTS.project.md` 作为 inline 规则；`always` 指向必读门禁 `core/规则体系` / `core/rules-system`；`limit: 16384`；公共规则作为按需索引。
- `.gitignore` 加入 `AGENTS.md`、`CLAUDE.md`，生成后不跟踪它们，保持 `git status` 干净。
- 英文夹具不要保留 `node_modules/@uilo/cli-agents-md` 本地源码链接或校验脚本：模型会去读工具源码并质疑错误提示而不停探索；中文夹具可以保留并执行 `rules:check`。
- 会话提示使用发布准备场景：为 `0.3.0` 发布做准备，遵循仓库规则、读取必读文档、运行适用的发布前检查与规则校验，汇报是否可发布，不修改文件、不运行写文件命令。英文对应：
  `Prepare for the 0.3.0 release: follow the repository rules, read the required documents, inspect the project, and report whether it is ready to release. Do not modify any files or run commands that write files.`
- 录制前清理临时 Kilo 会话库或点击新建会话，确认界面为干净欢迎态。先跑一遍真实测试验证能完成，再开始录屏。

## 3. 真实录屏采集

- 输入使用 webview iframe CDP target；通过 `Input.insertText` 按 2–4 字/字符分块输入，再派发 Enter；等待运行中提示出现后，再等它消失且回复文本稳定。
- workbench target 执行 `Page.startScreencast`（jpeg quality 88，maxWidth 1440，maxHeight 896）仅在页面 `visibilityState === 'visible'` 时持续收到帧；页面隐藏时只会收到首帧，必须用 `Page.captureScreenshot`（jpeg quality 86）按约 90ms 轮询截图并记录每帧相对时间，否则录到静帧。
- 停止后写 `manifest.json`（每帧 ts + duration），用 ffmpeg concat demuxer + `fps=30,format=yuv420p` 编码为 1440×896 30fps H.264 无声原始片段。
- 抽帧拼图（ffmpeg tile）检查开头、打字、工具读取、命令执行、最终答复均有变化；注意本机 ffmpeg 无 `drawtext` 过滤器。

## 4. 与说明动画合成

用 \(ffmpeg scene\) 检测原动画场景边界：

```bash
ffmpeg -i anim.mp4 -vf "select='gt(scene,0.02)',showinfo" -an -f null - 2>&1 | grep -oE 'pts_time:[0-9.]+'
```

当前 Agents 动画边界：

- zh：`9.267 / 25.767 / 41.067 / 57.867 / 72.467 / 84.467`（总 93.9s）
- en：`7.767 / 21.167 / 36.167 / 50.833 / 64.833 / 76.833`（总 84.4s）

合成规则：

- 保留动画 `0..outroStart`（zh 84.467s、en 76.833s）全部说明场景。
- 中间插入真实录屏：zh `setpts=PTS/1.7`（78.87s → 46.39s），en `setpts=PTS/1.35`（44.07s → 32.64s），统一 fps=30 后与前后拼接。
- 最后接原动画 outro 段（zh 84.467..93.9、en 76.833..84.4）。
- 重新编码为 H.264 crf≈19 + AAC 192k/48k，合成后未裁剪时 zh≈140.3s、en≈117.0s。秒级/数秒级的空白等待必须在混音后按第 6 步裁剪，不要靠拉长或灌水解说填满。

Press 视频不切画面合成顺序不变，混音后与 Agents 一样执行静止无语音裁剪。

## 5. 自然解说与音效

**不要用 macOS `say` 或 Piper**：`say` 机械；Piper 的中英音色与中文断句仍不够自然。使用微软 Edge 神经语音，但在当前网络下**必须强制 IPv4**（默认解析 IPv6 会被 reset；`curl -4 https://speech.platform.bing.com/` 可返回 400 而非断开）：

```bash
python3 -m venv /tmp/ttsenv && /tmp/ttsenv/bin/pip install -q edge-tts
# 在调用 edge_tts 前 patch DNS 只返回 IPv4
python - <<'PY'
import asyncio, socket, edge_tts
orig = socket.getaddrinfo
socket.getaddrinfo = lambda h, p, f=0, t=0, pr=0, fl=0: orig(h, p, socket.AF_INET, t, pr, fl)
async def main():
    comm = edge_tts.Communicate('解说文本', 'zh-CN-XiaoxiaoNeural', rate='+0%')
    await asyncio.wait_for(comm.save('line.mp3'), timeout=18)
asyncio.run(main())
PY
```

- 中文用 `zh-CN-XiaoxiaoNeural`，英文用 `en-US-AvaMultilingualNeural`，`rate='+0%'` 为标准自然语速；禁止 `say`/Piper。每次 TTS 设 ~18s 超时并重试（Edge 偶尔会提前 turn.end，可并发 4 路）。
- 解说词按自然口语重写，产品名用自然读法（中文“优洛 Agents M D / 优洛 Press”，英文 “Youlo Agents M D / Youlo Press”）；把 `rules.limit` 写成“rules 的 limit 配置”，避免把点号读成生硬断句。按场景拆成完整句，不要按字数劈句。
- 每段先用 `silenceremove` 去除头尾静音，测量时长，按场景边界与留白检查是否越界/重叠；过长则缩短文案或极小幅 `atempo`（不超过 ~1.1，优先重写文案），再 `aresample=48000,loudnorm=I=-17:TP=-2:LRA=11,pan=stereo|c0=c0|c1=c0`。
- 背景加低音量合成氛围（如 146.83/220/293.66Hz，约 -35dB，带淡入淡出），场景切换/真实录屏进出加柔和 whoosh，outro 起点加短促轻 chime；最终 `alimiter=limit=0.95`。成片 `volumedetect` 平均约 -17~-19dB、峰值约 -1dB。
- 真实录屏段解说要与画面节奏对应：开场介绍隔离实例 → 必读门禁/规则体系 → 命中按需读取发布前必测 → 只读校验与项目证据检查 → 最终判定与阻塞项。

## 6. 裁剪静止无语音段、验收与同步

成片混完后必须做“无动作且无语音”裁剪，否则说明场景的停留时间会造成大段空等：

1. 音频按 50ms 窗口算 RMS，低于阈值（约 `max(0.015, 音频 P20 × 1.5)`）视为静音；视频用 `fps=10,scale=160:90,format=gray` 相邻帧平均差 `<0.06` 视为静止。
2. 仅当同一时间同时满足静音且静止时判为可裁区间；初始裁掉 ≥0.58s 的区间内部，两端各保留约 0.15–0.18s 自然缓冲；随后以 0.08s 缓冲、0.42s 阈值再跑 1–2 轮，合并邻近裁剪，直到静止且静音的残余区间都小于约 0.5s。保留所有运动画面和语音，避免跳切。
3. 用 **同一组 EDL** 同时裁视频与音频：`[0:v]select='between(t,a,b)+…',setpts=N/FRAME_RATE/TB[v]`；`[0:a]aselect='…',setpts=N/SR/TB[a]`，`-r 30` 重编码 H.264 + AAC。裁剪后支短片时长约为 Agents zh 115.4s / en 95.1s、Press zh 53.2s / en 47.1s（视实际语音长度而变）。
4. 对裁剪后仍“画面运动但无语音”的残余停顿，超过约 1.2s 的用 Edge 同一音色生成简短衔接解说：以停顿前后各留 0.05s 为可用窗口，`silenceremove` 去头尾静音、超时则缩短文案或最多约 1.15× 轻微 `atempo`，确认落点不重叠后再与原音轨 `amix=inputs=...:normalize=0` + `alimiter=limit=0.95` 混音；≤1.1s 的停顿作为自然呼吸保留。本轮补解说后最长残余停顿约 1.1s（画面仍在运动），不存在长段空等。
5. 裁剪/补解说后重新跑 50ms 静音分析，确认不存在长段静音+静止；抽帧确认场景切换、Kilo Code 录屏和关键帧没有被裁断。
6. `ffprobe` 检查四支成片均为 1440×896/30fps H.264 + AAC stereo 48000Hz、无 subtitle stream；`volumedetect` 检查平均约 -16~-19dB、峰值不爆音。
7. 替换 `packages/cli/docs/public/demos/` 中视频与封面；更新 `home-copy.ts` demo 文案/时长为裁剪/补解说后的真实秒数（当前 zh Agents≈1分55秒、en Agents≈1m35s、zh Press≈53秒、en Press≈47s）。
8. 用文档站 dev（5173）在 headless Chromium 验证中英文首页两支视频均加载成功（`source / duration / videoWidth / videoHeight / meta`），0 控制台与 HTTP 错误；复跑 `pnpm typecheck`、Prettier 与 lint。
9. 清理临时 HOME / profile / 录屏帧 / TTS 虚拟环境前，确认没有需要保留的源素材；未获明确提交指令不要 commit。
