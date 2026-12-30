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
mkdir -p "$LAB/photos" "$OUT/exports"
rm -f "$LAB/command.json" "$LAB/status.json"
# A command left behind would re-run its action on the next app launch.
trap 'rm -f "$LAB/command.json"' EXIT
cp "$PHOTOS"/portrait.jpg "$PHOTOS"/landscape.jpg "$PHOTOS"/panorama.jpg "$LAB/photos/"

LOG="$OUT/results.tsv"
printf 'step\tstatus\terror\tdirection\toverflows\tphoto\texport\n' > "$LOG"
nonce=0

status_field() { python3 -I -c 'import json,sys; s=json.load(open(sys.argv[1])); v=s; [v := (v or {}).get(k) for k in sys.argv[2].split(".")]; print("" if v is None else v)' "$LAB/status.json" "$1"; }

# step <name> <json-fields-without-nonce> [timeout-seconds]
step() {
  local name=$1 body=$2 timeout=${3:-120}
  nonce=$((nonce + 1))
  printf '{"nonce":"%s"%s}\n' "$nonce" "${body:+,$body}" > "$LAB/command.json.tmp"
  mv "$LAB/command.json.tmp" "$LAB/command.json"
  local waited=0
  until [[ -f "$LAB/status.json" && "$(status_field nonce)" == "$nonce" && "$(status_field ready)" == "True" ]]; do
    sleep 0.5; waited=$((waited + 1))
    if (( waited > timeout * 2 )); then echo "TIMEOUT at step $name" >&2; break; fi
  done
  sleep 1.5 # let the last frame paint
  xcrun simctl io "$UDID" screenshot "$OUT/$name.png" > /dev/null 2>&1
  cp "$LAB/status.json" "$OUT/$name.status.json"
  local export_uri; export_uri=$(status_field lastExport.uri)
  local export_copy=""
  if [[ -n "$export_uri" && "$body" == *'"run":"export-'* || -n "$export_uri" && "$body" == *'"run":"stress"'* ]]; then
    local src=${export_uri#file://}
    export_copy="$OUT/exports/$name.${src##*.}"
    cp "$src" "$export_copy"
  fi
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$(status_field status)" "$(status_field error)" \
    "$(status_field direction)" "$(status_field overflows)" "$(status_field photo.width)x$(status_field photo.height)" \
    "${export_copy##*/}" >> "$LOG"
  echo "step $nonce $name: $(status_field status) $(status_field error)"
}

photo_json() {
  local f="$LAB/photos/$1"
  local w h; w=$(sips -g pixelWidth "$f" | awk '/pixelWidth/{print $2}'); h=$(sips -g pixelHeight "$f" | awk '/pixelHeight/{print $2}')
  printf '"photo":"file://%s","pw":"%s","ph":"%s"' "$f" "$w" "$h"
}

# Reset: the app keeps its state between runs (e.g. a photo from the previous run's last step).
step "D0-reset" "\"sample\":\"0\",\"font\":\"noto-nastaliq-urdu\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"clear-photo\""
# D2: poetry + six golden strings, Nastaliq primary, centre, auto direction; PNG export of each.
for i in 0 1 2 3 4 5 6; do
  step "D2-sample$i-nastaliq" "\"sample\":\"$i\",\"font\":\"noto-nastaliq-urdu\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"export-png\""
done
# D3: Latin-led samples with Noto Sans primary.
for i in 5 6; do
  step "D3-sample$i-notosans" "\"sample\":\"$i\",\"font\":\"noto-sans\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"export-png\""
done
# D4: alignment on the poetry sample.
for a in right left; do
  step "D4-poetry-$a" "\"sample\":\"0\",\"font\":\"noto-nastaliq-urdu\",\"align\":\"$a\",\"dir\":\"auto\",\"run\":\"export-png\""
done
# D5 (automatable part): custom multiline text and an overflowing text.
step "D5-custom-multiline" "\"text\":\"سلام، دوستو!\\nآج 2026 کا آخری ہفتہ ہے۔\\nHappy Birthday علی!\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"export-png\""
long=$(python3 -I -c 'print(" ".join(["محبت زندگی کا خوبصورت احساس ہے"] * 12))')
step "D5-overflow" "\"text\":\"$long\",\"align\":\"center\",\"dir\":\"auto\",\"run\":\"export-png\""
# D6/D7: photos (import path with downsampling), PNG and JPEG exports.
step "D6-portrait" "\"sample\":\"0\",\"align\":\"center\",$(photo_json portrait.jpg),\"run\":\"export-png\""
step "D7-portrait-jpeg" "\"sample\":\"0\",\"run\":\"export-jpeg\""
step "D6-landscape" "\"sample\":\"4\",$(photo_json landscape.jpg),\"run\":\"export-jpeg\""
step "D6-panorama" "\"sample\":\"1\",$(photo_json panorama.jpg),\"run\":\"export-png\""
# D11: ten consecutive exports with a photo set.
step "D11-stress" "\"sample\":\"0\",\"run\":\"stress\"" 300
echo "done: $OUT"
