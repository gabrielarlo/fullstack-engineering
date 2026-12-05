#!/bin/sh
# Refresh only the models already installed on Ollama/Ollaya, then report via n8n webhook.
set -u

OLLAMA_BIN=/opt/homebrew/bin/ollama
OLLAYA_BIN=/usr/local/bin/ollaya
JQ=/opt/homebrew/bin/jq
CURL=/usr/bin/curl
WEBHOOK_URL=https://pop-os.mule-qilin.ts.net:5678/webhook/nod-schedules

OLLAMA_HOST=127.0.0.1:11436; export OLLAMA_HOST
OLLAYA_HOST=127.0.0.1:11437; export OLLAYA_HOST

START=$(date +%s)
TMP=$(mktemp -d "${TMPDIR:-/tmp}/model-update.XXXXXX") || exit 1
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

: > "$TMP/ok"
: > "$TMP/fail"
: > "$TMP/errors"

# Capture installed model names only; a failed/empty/odd list is a failure, never a green run.
collect() {
  label=$1
  bin=$2
  out=$3
  rm -f "$out"
  if ! "$bin" list > "$TMP/$label.list" 2> "$TMP/$label.err"; then
    printf '%s list failed: %s\n' "$label" "$(tail -n 1 "$TMP/$label.err")" >> "$TMP/errors"
    return 1
  fi
  awk 'NR>1 && $1 != "" {print $1}' "$TMP/$label.list" > "$out"
  if [ ! -s "$out" ]; then
    printf '%s returned no installed models\n' "$label" >> "$TMP/errors"
    return 1
  fi
  bad=$(awk 'index($0, ":") == 0 {print}' "$out")
  if [ -n "$bad" ]; then
    printf '%s unexpected model names: %s\n' "$label" "$bad" >> "$TMP/errors"
    return 1
  fi
  return 0
}

pull_all() {
  label=$1
  bin=$2
  file=$3
  [ -s "$file" ] || return 0
  while IFS= read -r model; do
    [ -z "$model" ] && continue
    if "$bin" pull "$model" > "$TMP/last.out" 2>&1; then
      printf '%s: %s\n' "$label" "$model" >> "$TMP/ok"
    else
      printf '%s: %s (%s)\n' "$label" "$model" "$(tail -n 1 "$TMP/last.out")" >> "$TMP/fail"
    fi
  done < "$file"
}

count() { grep -c "$1" "$2" 2>/dev/null || true; }

collect ollama "$OLLAMA_BIN" "$TMP/ollama.models" || printf 'ollama: list failed\n' >> "$TMP/fail"
collect ollaya "$OLLAYA_BIN" "$TMP/ollaya.models" || printf 'ollaya: list failed\n' >> "$TMP/fail"

pull_all ollama "$OLLAMA_BIN" "$TMP/ollama.models"
pull_all ollaya "$OLLAYA_BIN" "$TMP/ollaya.models"

OLLAMA_OK=$(count '^ollama:' "$TMP/ok")
OLLAMA_FAIL=$(count '^ollama:' "$TMP/fail")
OLLAYA_OK=$(count '^ollaya:' "$TMP/ok")
OLLAYA_FAIL=$(count '^ollaya:' "$TMP/fail")
TOTAL_FAIL=$((OLLAMA_FAIL + OLLAYA_FAIL))

if [ "$TOTAL_FAIL" -eq 0 ]; then TAGS=white_check_mark; else TAGS=warning; fi

MSG="$TMP/message.md"
{
  printf '**Model refresh: %s**\n\n' "$(date '+%a %Y-%m-%d %H:%M')"
  printf 'Ollama: %s updated, %s failed\n' "$OLLAMA_OK" "$OLLAMA_FAIL"
  printf 'Ollaya: %s updated, %s failed\n' "$OLLAYA_OK" "$OLLAYA_FAIL"
  printf 'Duration: %ss\n\n' "$(( $(date +%s) - START ))"
  printf '*Updated*\n'
  if [ -s "$TMP/ok" ]; then sed 's/^/- /' "$TMP/ok"; else printf -- '- none\n'; fi
  printf '\n*Failed*\n'
  if [ -s "$TMP/fail" ]; then sed 's/^/- /' "$TMP/fail"; else printf -- '- none\n'; fi
  if [ -s "$TMP/errors" ]; then
    printf '\n*Errors*\n'
    sed 's/^/- /' "$TMP/errors"
  fi
} > "$MSG"

"$JQ" -n --arg title 'Weekly model refresh' --arg tags "$TAGS" --rawfile message "$MSG" \
  '{title:$title, tags:$tags, message:$message}' > "$TMP/payload.json" || exit 1

CODE=$("$CURL" -sS -o "$TMP/webhook.out" -w '%{http_code}' \
  -H 'Content-Type: application/json' \
  --data-binary @"$TMP/payload.json" \
  --max-time 30 "$WEBHOOK_URL" 2>> "$TMP/errors") || CODE=000

printf 'webhook HTTP %s\n' "$CODE"
if [ "$CODE" != "200" ]; then
  printf 'webhook failed: %s\n' "$(cat "$TMP/webhook.out" 2>/dev/null)" >&2
  exit 1
fi
exit 0
