#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SITES_ROOT="$(cd "$DIR/../../../../.." && pwd)"
HF_PLUGIN_CLI="$SITES_ROOT/Games/.agents/skills/hyperframes/scripts/plugin-cli.mjs"

resolve_hf() {
  if [[ -n "${HF_BIN:-}" ]] && [[ -x "$HF_BIN" ]]; then
    echo "$HF_BIN"
    return 0
  fi
  if command -v hyperframes >/dev/null 2>&1; then
    command -v hyperframes
    return 0
  fi
  local cached
  for cached in "$HOME"/.npm/_npx/*/node_modules/.bin/hyperframes; do
    if [[ -x "$cached" ]]; then
      echo "$cached"
      return 0
    fi
  done
  if [[ -f "$HF_PLUGIN_CLI" ]]; then
    echo "node:$HF_PLUGIN_CLI"
    return 0
  fi
  echo "[main-video] Error: hyperframes CLI not found." >&2
  return 1
}

HF_RESOLVED="$(resolve_hf)"

run_hf() {
  if [[ "$HF_RESOLVED" == node:* ]]; then
    node "${HF_RESOLVED#node:}" "$@"
  else
    "$HF_RESOLVED" "$@"
  fi
}

cd "$DIR"
node build-composition.mjs
run_hf check --json
OUT_PATH="$(node -e 'console.log(JSON.parse(require("fs").readFileSync("trailer.config.json","utf8")).outputPath || "../demo.mp4")')"
run_hf render --output "$OUT_PATH"
echo "[main-video] Rendered $OUT_PATH"
