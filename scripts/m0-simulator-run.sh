#!/usr/bin/env bash
# M0 lab simulator runner: drives the installed M0 render lab on an iOS simulator through
# Documents/m0-lab/command.json (see src/features/lab/labCommand.ts), takes a screenshot after
# each step and copies every export out. Needs no taps and no Screen Recording permission.
#
# Usage: scripts/m0-simulator-run.sh [<simulator>] <output-dir> <photo-dir> [bundle-id]
#   <simulator> is a device name (e.g. "M0 iPhone 18 Pro Max"), a UDID, or "booted";
#   it defaults to $M0_SIMULATOR, then to the single booted simulator. Nothing is hardcoded:
#   the resolved device, model and iOS version are written to <output-dir>/simulator.txt.
#   <photo-dir> must contain portrait.jpg, landscape.jpg and panorama.jpg; their pixel sizes
#   are read with sips. Simulator results are not physical-device evidence.
#
# The app must be a test build bundled with EXPO_PUBLIC_M0_LAB_AUTOMATION=1 (see
# src/features/lab/automation.ts); other builds ignore the command file, so every step
# times out. The run fails closed: it exits non-zero at the first step that is not
# acknowledged in time, is rejected or failed by the app, or (for export steps) does not
# yield a fresh 1080x1920 export of its own. Nothing is copied for a failed step.
# Tuning (tests): M0_STEP_TIMEOUT (s, default 120), M0_STRESS_TIMEOUT (300), M0_SETTLE_SECONDS (1.5).
set -euo pipefail

if [[ $# -eq 2 ]]; then set -- "${M0_SIMULATOR:-booted}" "$@"; fi
SIM=${1:?simulator name, UDID or booted}
OUT=${2:?output dir}
PHOTOS=${3:?photo dir}
BUNDLE=${4:-local.m0.urducreatorstudio}

# Resolve <simulator> to exactly one available device: prints "udid<TAB>name<TAB>model<TAB>runtime".
resolve_simulator() {
  xcrun simctl list devices available -j | python3 -I -c '
import json, sys
want = sys.argv[1]
types = {}
devices = json.load(sys.stdin)["devices"]
found = []
for runtime, devs in devices.items():
    version = runtime.rsplit(".", 1)[-1].replace("iOS-", "iOS ").replace("-", ".")
    for d in devs:
        model = d.get("deviceTypeIdentifier", "").rsplit(".", 1)[-1].replace("-", " ")
        hit = d["udid"] == want or d["name"] == want or (want == "booted" and d["state"] == "Booted")
        if hit:
            found.append("	".join([d["udid"], d["name"], model, version]))
if len(found) != 1:
    sys.exit(f"m0-simulator-run: expected one simulator matching {want!r}, found {len(found)}"
             + ("".join(f"\n  {f}" for f in found)) + "\n  (list them with: xcrun simctl list devices available)")
print(found[0])
' "$1"
}
IFS=$'\t' read -r UDID SIM_NAME SIM_MODEL SIM_RUNTIME < <(resolve_simulator "$SIM")
mkdir -p "$OUT"
printf 'name\t%s\nmodel\t%s\nruntime\t%s\nudid\t%s\nbundle\t%s\n' "$SIM_NAME" "$SIM_MODEL" "$SIM_RUNTIME" "$UDID" "$BUNDLE" > "$OUT/simulator.txt"
echo "simulator: $SIM_NAME ($SIM_MODEL, $SIM_RUNTIME) $UDID"

DATA=$(xcrun simctl get_app_container "$UDID" "$BUNDLE" data)
LAB="$DATA/Documents/m0-lab"
STEP_TIMEOUT=${M0_STEP_TIMEOUT:-120}
STRESS_TIMEOUT=${M0_STRESS_TIMEOUT:-300}
SETTLE=${M0_SETTLE_SECONDS:-1.5}
mkdir -p "$LAB/photos" "$OUT/exports"
rm -f "$LAB/command.json" "$LAB/status.json"
# The app consumes each command and refuses expired ones; this also clears a command the
# app never picked up.
trap 'rm -f "$LAB/command.json" "$LAB/command.json.tmp"' EXIT
cp "$PHOTOS"/portrait.jpg "$PHOTOS"/landscape.jpg "$PHOTOS"/panorama.jpg "$LAB/photos/"

now_ms() { python3 -I -c 'import time; print(int(time.time() * 1000))'; }
RUN_ID="m0-$(now_ms)-$$"
SEEN="$OUT/.exports-seen"
: > "$SEEN"
LOG="$OUT/results.tsv"
printf 'step\tcommand\tstate\terror\tdirection\toverflows\tphoto\texport\n' > "$LOG"
n=0

fail() {
  printf '%s\t%s\tFAIL\t%s\t-\t-\t-\t-\n' "$1" "$2" "$3" >> "$LOG"
  echo "m0-simulator-run: FAIL at step $1 ($2): $3" >&2
  exit 1
}

# One validated snapshot of status.json for command <id>, saved to <file>. Prints
# state, error, export path, direction, overflows, photo size (unit-separated) when the
# acknowledgement for <id> is final; exits 1 while it is missing, unreadable, running or
# for another command.
ack_snapshot() {
  python3 -I - "$LAB/status.json" "$1" "$2" <<'PY'
import json, sys
path, want, keep = sys.argv[1:4]
try:
    raw = open(path, encoding="utf-8").read()
    ack = json.loads(raw)
except (OSError, ValueError):
    sys.exit(1)
if not isinstance(ack, dict) or ack.get("protocol") != 2 or ack.get("commandId") != want:
    sys.exit(1)
state = ack.get("state")
if state not in ("done", "failed", "rejected"):
    sys.exit(1)
open(keep, "w", encoding="utf-8").write(raw)
result = ack.get("result") or {}
export = (result.get("export") or {}).get("uri") or ""
lab = ack.get("lab") or {}
photo = lab.get("photo") or {}
size = f"{photo.get('width')}x{photo.get('height')}" if photo else "-"
fields = [state, ack.get("error") or "-", export[len("file://"):] if export.startswith("file://") else export,
          str(lab.get("direction", "-")), str(lab.get("overflows", "-")), size]
print("\x1f".join(f.replace("\x1f", " ").replace("\n", " ") or "-" for f in fields))
PY
}

pixel_size() { sips -g pixelWidth -g pixelHeight "$1" 2>/dev/null | awk '/pixelWidth/{w=$2} /pixelHeight/{h=$2} END{print w "x" h}'; }
mtime_ms() { python3 -I -c 'import os, sys; print(int(os.stat(sys.argv[1]).st_mtime * 1000))' "$1"; }

# step <name> <json-fields> <expect: export|none> [timeout-seconds]
step() {
  local name=$1 body=$2 expect=$3 timeout=${4:-$STEP_TIMEOUT}
  n=$((n + 1))
  local id="$RUN_ID-$n" issued; issued=$(now_ms)
  printf '{"id":"%s","expiresAt":%s%s}\n' "$id" "$((issued + timeout * 1000))" "${body:+,$body}" > "$LAB/command.json.tmp"
  mv "$LAB/command.json.tmp" "$LAB/command.json"

  local snap="" deadline=$((SECONDS + timeout))
  until snap=$(ack_snapshot "$id" "$OUT/$name.ack.json"); do
    (( SECONDS < deadline )) || fail "$name" "$id" "timeout after ${timeout}s: no final acknowledgement for this command"
    sleep 0.2
  done
  local state err src direction overflows photo
  IFS=$'\x1f' read -r state err src direction overflows photo <<< "$snap"
  [[ $state == "done" ]] || fail "$name" "$id" "command $state: $err"

  local copy="-"
  if [[ $expect == export ]]; then
    [[ $src != "-" && -n $src ]] || fail "$name" "$id" "acknowledged with no export"
    if grep -qxF "$src" "$SEEN"; then fail "$name" "$id" "stale export: $src was already used by an earlier step"; fi
    [[ -f $src ]] || fail "$name" "$id" "export file missing: $src"
    (( $(mtime_ms "$src") >= issued - 1000 )) || fail "$name" "$id" "stale export: $src is older than the command"
    local size; size=$(pixel_size "$src")
    [[ $size == 1080x1920 ]] || fail "$name" "$id" "export is $size, expected 1080x1920"
    echo "$src" >> "$SEEN"
    copy="$name.${src##*.}"
    cp "$src" "$OUT/exports/$copy"
  fi
  sleep "$SETTLE" # let the last frame paint
  xcrun simctl io "$UDID" screenshot "$OUT/$name.png" > /dev/null 2>&1 || fail "$name" "$id" "screenshot failed"
  printf '%s\t%s\t%s\t-\t%s\t%s\t%s\t%s\n' "$name" "$id" "$state" "$direction" "$overflows" "$photo" "$copy" >> "$LOG"
  echo "step $n $name: $state, export: $copy"
}

photo_json() {
  local f="$LAB/photos/$1" size; size=$(pixel_size "$f")
  printf '"photo":"file://%s","pw":"%s","ph":"%s"' "$f" "${size%x*}" "${size#*x}"
}

# Reset: the app keeps its state between runs (e.g. a photo from the previous run's last step).
step "D0-reset" "\"sample\":\"0\",\"font\":\"noto-nastaliq-urdu\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"clear-photo\"" none
# D2: poetry + six golden strings, Nastaliq primary, centre, auto direction; PNG export of each.
for i in 0 1 2 3 4 5 6; do
  step "D2-sample$i-nastaliq" "\"sample\":\"$i\",\"font\":\"noto-nastaliq-urdu\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"export-png\"" export
done
# D3: Latin-led samples with Noto Sans primary.
for i in 5 6; do
  step "D3-sample$i-notosans" "\"sample\":\"$i\",\"font\":\"noto-sans\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"export-png\"" export
done
# D4: alignment on the poetry sample.
for a in right left; do
  step "D4-poetry-$a" "\"sample\":\"0\",\"font\":\"noto-nastaliq-urdu\",\"align\":\"$a\",\"dir\":\"auto\",\"run\":\"export-png\"" export
done
# D5 (automatable part): custom multiline text and an overflowing text.
step "D5-custom-multiline" "\"text\":\"سلام، دوستو!\\nآج 2026 کا آخری ہفتہ ہے۔\\nHappy Birthday علی!\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"export-png\"" export
long=$(python3 -I -c 'print(" ".join(["محبت زندگی کا خوبصورت احساس ہے"] * 12))')
step "D5-overflow" "\"text\":\"$long\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"export-png\"" export
# D6/D7: photos (import path with downsampling), PNG and JPEG exports.
step "D6-portrait" "\"sample\":\"0\",\"align\":\"center\",$(photo_json portrait.jpg),\"run\":\"export-png\"" export
step "D7-portrait-jpeg" "\"sample\":\"0\",\"run\":\"export-jpeg\"" export
step "D6-landscape" "\"sample\":\"4\",$(photo_json landscape.jpg),\"run\":\"export-jpeg\"" export
step "D6-panorama" "\"sample\":\"1\",$(photo_json panorama.jpg),\"run\":\"export-png\"" export
# D11: ten consecutive exports with a photo set.
step "D11-stress" "\"sample\":\"0\",\"run\":\"stress\"" export "$STRESS_TIMEOUT"
echo "done: $OUT (all $n steps acknowledged; $(wc -l < "$SEEN" | tr -d ' ') fresh exports)"
