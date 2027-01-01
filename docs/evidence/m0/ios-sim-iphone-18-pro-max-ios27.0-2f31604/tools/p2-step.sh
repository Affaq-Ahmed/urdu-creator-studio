#!/usr/bin/env bash
# p2-step.sh <out> <name> <json-fields> <expected-state: done|failed|running> [timeout-s]
# One protocol-2 lab command (same rules as scripts/m0-simulator-run.sh): unique id, expiry,
# wait for the acknowledgement of this id only, fail on timeout or any other final state.
set -euo pipefail
OUT=$1 NAME=$2 BODY=$3 WANT=$4 TIMEOUT=${5:-60}
SIM="${M0_SIMULATOR:-M0 iPhone 18 Pro Max}"
LAB="$(xcrun simctl get_app_container "$SIM" local.m0.urducreatorstudio data)/Documents/m0-lab"; mkdir -p "$OUT"
NOW=$(python3 -I -c 'import time;print(int(time.time()*1000))'); ID="p2-$NOW-$$"
printf '{"id":"%s","expiresAt":%s,%s}\n' "$ID" "$((NOW + TIMEOUT*1000))" "$BODY" > "$LAB/c.tmp"; mv "$LAB/c.tmp" "$LAB/command.json"
END=$((SECONDS + TIMEOUT)); RES=""
while :; do
  RES=$(python3 -I - "$LAB/status.json" "$ID" "$WANT" <<'PY' || true
import json,sys
p,want_id,want=sys.argv[1:4]
try: a=json.load(open(p))
except Exception: sys.exit(1)
if a.get("commandId")!=want_id: sys.exit(1)
s=a.get("state")
if s==want or s in ("done","failed","rejected"):
    print(json.dumps(a)); sys.exit(0)
sys.exit(1)
PY
)
  [[ -n $RES ]] && break
  (( SECONDS < END )) || { echo "FAIL $NAME: timeout waiting for $WANT ack of $ID" >&2; rm -f "$LAB/command.json"; exit 1; }
  sleep 0.2
done
echo "$RES" > "$OUT/$NAME.ack.json"
STATE=$(python3 -I -c 'import json,sys;print(json.load(open(sys.argv[1]))["state"])' "$OUT/$NAME.ack.json")
sleep 1.5; xcrun simctl io "$SIM" screenshot "$OUT/$NAME.png" >/dev/null 2>&1
[[ $STATE == "$WANT" ]] || { echo "FAIL $NAME: expected $WANT, got $STATE: $(cat "$OUT/$NAME.ack.json")" >&2; exit 1; }
python3 -I -c 'import json,sys;a=json.load(open(sys.argv[1]));e=(a.get("result") or {}).get("export") or {};print(sys.argv[2], a["state"], "| error:", a["error"], "| export:", e.get("uri","-")[-34:])' "$OUT/$NAME.ack.json" "$NAME"
