#!/usr/bin/env bash
# Regenerates public/audio/voice/{zh,en}-{0..3}.m4a with macOS `say`.
# Prompt texts mirror AI_VOICE_PROMPTS in src/data/glasses-data.ts — keep them in sync.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/audio/voice"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

ZH_VOICE="${ZH_VOICE:-Tingting}"
EN_VOICE="${EN_VOICE:-Samantha}"
ZH_RATE="${ZH_RATE:-}"
EN_RATE="${EN_RATE:-}"

ZH_PROMPTS=(
  "前方 2.4 米人行绿灯亮起，右侧有静止单车，请略向左偏行。"
  "检测到前方 1.1 米台阶向下三级，请放慢脚步。"
  "识别药盒说明：布洛芬缓释胶囊，每日两次，每次一粒。"
  "盲道连续畅通，前方 5 米右转进入无障碍通道。"
)
EN_PROMPTS=(
  "Crosswalk signal green 2.4 meters ahead. Parked bicycle on your right; veer slightly left."
  "Three steps descending in 1.1 meters. Please slow your pace."
  "Label read: Ibuprofen sustained-release, one capsule twice daily after meals."
  "Tactile path clear. Turn right in 5 meters toward the accessible entrance."
)

render() {
  local voice="$1" rate="$2" name="$3" text="$4"
  local args=(-v "$voice" -o "$TMP/$name.aiff")
  [[ -n "$rate" ]] && args+=(-r "$rate")
  say "${args[@]}" "$text"
  afconvert -f m4af -d "aac@44100" -b 96000 "$TMP/$name.aiff" "$OUT/$name.m4a"
  echo "rendered $OUT/$name.m4a"
}

for i in "${!ZH_PROMPTS[@]}"; do render "$ZH_VOICE" "$ZH_RATE" "zh-$i" "${ZH_PROMPTS[$i]}"; done
for i in "${!EN_PROMPTS[@]}"; do render "$EN_VOICE" "$EN_RATE" "en-$i" "${EN_PROMPTS[$i]}"; done
