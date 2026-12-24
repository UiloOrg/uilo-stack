#!/bin/zsh
# 准备并启动隔离 VS Code（仅复制认证/模型配置到临时 HOME；不改用户正式 profile）。
# 用法: prepare-isolated-vscode.sh <en|zh> <project-dir> [work-dir]
# 首次运行需在隔离窗口里手动: 选 HIGH AUTONOMY、把 Kilo Code 移到辅助侧边栏并最大化、隐藏活动栏。
set -euo pipefail

LANG_CODE="${1:?en|zh}"
PROJECT_DIR="${2:?project-dir}"
if [[ "$LANG_CODE" != "en" && "$LANG_CODE" != "zh" ]]; then
  echo "语言必须是 en 或 zh" >&2
  exit 2
fi
WORK="${3:-/tmp/uilo-vscode-record-$LANG_CODE}"
REAL_HOME="${REAL_HOME:-$HOME}"
PORT="${CDP_PORT:-39333}"
CODE_BIN="${CODE_BIN:-/Applications/Visual Studio Code.app/Contents/MacOS/Code}"
TAG="$LANG_CODE"
HOME_DIR="$WORK/home-$TAG"
PROFILE_DIR="$WORK/vscode-$TAG"
EXT_DIR="$WORK/extensions"
EXT_SRC="$REAL_HOME/.vscode/extensions"

if [[ "${KILO_RECORD_RESET:-0}" == "1" ]]; then
  rm -rf "$HOME_DIR" "$PROFILE_DIR" "$EXT_DIR"
fi
mkdir -p "$HOME_DIR/.local/share/kilo" "$HOME_DIR/.config/kilo" "$HOME_DIR/.local/state/kilo" "$PROFILE_DIR/User" "$EXT_DIR"

copy_private() {
  local src="$1" dst="$2"
  if [[ -f "$src" ]]; then
    cp "$src" "$dst"
    chmod 600 "$dst"
  else
    echo "缺少隔离运行所需文件: $src" >&2
    exit 1
  fi
}
copy_private "$REAL_HOME/.local/share/kilo/auth.json" "$HOME_DIR/.local/share/kilo/auth.json"
copy_private "$REAL_HOME/.local/share/kilo/account.json" "$HOME_DIR/.local/share/kilo/account.json"
if [[ -f "$REAL_HOME/.config/kilo/kilo.jsonc" ]]; then
  cp "$REAL_HOME/.config/kilo/kilo.jsonc" "$HOME_DIR/.config/kilo/kilo.jsonc"
fi
for f in model.json vscode-model.json; do
  [[ -f "$REAL_HOME/.local/state/kilo/$f" ]] && cp "$REAL_HOME/.local/state/kilo/$f" "$HOME_DIR/.local/state/kilo/$f"
done

for pattern in 'kilocode.kilo-code-*' 'zhuangtongfa.material-theme-*' 'ms-ceintl.vscode-language-pack-zh-hans-*'; do
  dirs=("$EXT_SRC"/${~pattern}(N))
  if (( ${#dirs[@]} == 0 )); then
    echo "未找到扩展: $pattern" >&2
    exit 1
  fi
  src="${dirs[-1]}"
  ln -sfn "$src" "$EXT_DIR/${src:t}"
done

KILO_LANG="en"
LOCALE_ARG="en"
APP_LANG="en_US.UTF-8"
if [[ "$LANG_CODE" == "zh" ]]; then
  KILO_LANG="zh"
  LOCALE_ARG="zh-cn"
  APP_LANG="zh_CN.UTF-8"
fi

if [[ ! -f "$PROFILE_DIR/User/settings.json" ]]; then
  cat > "$PROFILE_DIR/User/settings.json" <<JSON
{
  "workbench.colorTheme": "One Dark Pro",
  "workbench.activityBar.location": "default",
  "workbench.secondarySideBar.defaultVisibility": "maximized",
  "workbench.secondarySideBar.forceMaximized": true,
  "workbench.startupEditor": "none",
  "workbench.tips.enabled": false,
  "notifications.doNotDisturbMode": true,
  "security.workspace.trust.enabled": false,
  "security.workspace.trust.startupPrompt": "never",
  "editor.accessibilitySupport": "off",
  "telemetry.telemetryLevel": "off",
  "update.mode": "none",
  "extensions.autoUpdate": false,
  "kilo-code.new.language": "$KILO_LANG"
}
JSON
else
  /usr/bin/python3 - "$PROFILE_DIR/User/settings.json" "$KILO_LANG" <<'PY'
import json, sys
path, lang = sys.argv[1], sys.argv[2]
with open(path) as f:
    data = json.load(f)
data['kilo-code.new.language'] = lang
with open(path, 'w') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
PY
fi

echo "启动隔离实例: lang=$LANG_CODE home=$HOME_DIR profile=$PROFILE_DIR port=$PORT"
echo "提示: 首次手动执行 Move View → Kilo Code → New Secondary Side Bar Entry，再 Toggle Maximized Secondary Side Bar；完成后把 settings.json 的 workbench.activityBar.location 改为 hidden 并重载窗口。"
exec env -i \
  HOME="$HOME_DIR" \
  TMPDIR="${TMPDIR:-/tmp}" \
  USER="${USER:-$(id -un)}" \
  LOGNAME="${LOGNAME:-$(id -un)}" \
  SHELL=/bin/zsh \
  LANG="$APP_LANG" \
  PATH="/Users/chujunyang/.nvm/versions/node/v24.18.0/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
  "$CODE_BIN" \
  --use-mock-keychain \
  --user-data-dir="$PROFILE_DIR" \
  --extensions-dir="$EXT_DIR" \
  --remote-debugging-port="$PORT" \
  --new-window \
  --locale="$LOCALE_ARG" \
  --skip-welcome --skip-release-notes --disable-workspace-trust \
  "$PROJECT_DIR"
