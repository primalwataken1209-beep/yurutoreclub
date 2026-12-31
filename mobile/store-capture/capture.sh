#!/bin/bash
# Runs the capture UI test on a fresh simulator for each device and language (iPhone/iPad x ja/en).
# Usage: bash capture.sh <App.app> <capture .xctestrun> <simulators.json from pick-simulators.cjs> <out dir>
# Stops at the first failure; no step is retried and no image is produced outside the test.
set -euo pipefail
app=$1; xctestrun=$2; picks=$3; out=$4
mkdir -p "$out"
field() { node -e 'const j=require(process.argv[1]);const v=process.argv[2].split(".").reduce((o,k)=>o[k],j);process.stdout.write(String(v))' "$picks" "$1"; }
runtime=$(field runtime.id)
[[ "$SHOT_DEVICE" == iphone || "$SHOT_DEVICE" == ipad ]] || exit 2
[[ "$SHOT_LANG" == ja || "$SHOT_LANG" == en ]] || exit 2
for dev in "$SHOT_DEVICE"; do
  type=$(field "$dev.id")
  for lang in "$SHOT_LANG"; do
    name="capture-$dev-$lang"
    udid=$(xcrun simctl create "$name" "$type" "$runtime")
    echo "$dev $lang $udid" >> "$out/simulators-used.txt"
    xcrun simctl boot "$udid"
    xcrun simctl bootstatus "$udid" -b
    xcrun simctl status_bar "$udid" override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 \
      --batteryState charged --batteryLevel 100
    xcrun simctl install "$udid" "$app"
    # Let first-boot simulator services settle before launching the single runner.
    sleep 30
    date -u +%FT%TZ
    code=0
    TEST_RUNNER_CAPTURE_LANG=$lang TEST_RUNNER_CAPTURE_DEVICE=$dev \
      xcodebuild test-without-building -parallel-testing-enabled NO -maximum-concurrent-test-simulator-destinations 1 -xctestrun "$xctestrun" -destination "id=$udid" \
      -resultBundlePath "$out/$dev-$lang.xcresult" || code=$?
    if (( code != 0 )); then
      # Keep the failure evidence (the test attaches a screenshot and the accessibility tree), then stop as before.
      mkdir -p "$out/failure"
      xcrun xcresulttool get test-results summary --path "$out/$dev-$lang.xcresult" > "$out/failure/$dev-$lang-summary.json" || true
      xcrun xcresulttool export attachments --path "$out/$dev-$lang.xcresult" --output-path "$out/failure/attachments-$dev-$lang" || true
      echo "test failed: $dev $lang (xcodebuild exit $code)" >&2
      exit "$code"
    fi
    xcrun xcresulttool export attachments --path "$out/$dev-$lang.xcresult" --output-path "$out/attachments-$dev-$lang"
    xcrun simctl shutdown "$udid"
  done
done
