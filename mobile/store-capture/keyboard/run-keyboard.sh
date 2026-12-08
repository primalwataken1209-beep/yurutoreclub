#!/bin/bash
# Runs the keyboard check (KeyboardCheckUITests) once per variant, device and language: {target, fix} x {iphone, ipad} x {ja, en},
# each on a fresh simulator with the software keyboard (no hardware keyboard connected).
# Usage: bash run-keyboard.sh <apps dir with <variant>-<lang>/App.app> <.xctestrun> <simulators.json> <out dir>
# Does NOT stop at a failed run: every run is attempted once (no retry) and recorded in <out>/runs.tsv as
#   name  setup(ok|failed:<step>)  xcodebuild exit  attachments export exit
# evaluate.cjs decides from runs.tsv and the exported result attachments; this script itself always exits 0 once runs.tsv exists.
set -uo pipefail
apps=$1; xctestrun=$2; picks=$3; out=$4
mkdir -p "$out"
runs="$out/runs.tsv"
printf 'name\tsetup\txcodebuild_exit\texport_exit\n' > "$runs"
field() { node -e 'const j=require(process.argv[1]);const v=process.argv[2].split(".").reduce((o,k)=>o[k],j);process.stdout.write(String(v))' "$picks" "$1"; }
runtime=$(field runtime.id) || { echo "cannot read $picks" >&2; exit 1; }

# The Simulator's own preference: no hardware keyboard, so a focused field brings up the software keyboard.
defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false

setup() { # setup <udid> <app>; prints the failed step
  local udid=$1 app=$2
  defaults write com.apple.iphonesimulator DevicePreferences -dict-add "$udid" \
    '<dict><key>ConnectHardwareKeyboard</key><false/></dict>' || { echo hw-keyboard-pref; return 1; }
  xcrun simctl boot "$udid" || { echo boot; return 1; }
  xcrun simctl bootstatus "$udid" -b > /dev/null || { echo bootstatus; return 1; }
  # Software keyboard on first use: no swipe-typing introduction over the keys, no autocorrection or capitals in "test".
  xcrun simctl spawn "$udid" defaults write com.apple.Preferences DidShowContinuousPathIntroduction -bool true || { echo kb-intro-pref; return 1; }
  xcrun simctl spawn "$udid" defaults write com.apple.Preferences KeyboardAutocorrection -bool false || { echo kb-autocorrect-pref; return 1; }
  xcrun simctl spawn "$udid" defaults write com.apple.Preferences KeyboardAutocapitalization -bool false || { echo kb-capitals-pref; return 1; }
  xcrun simctl install "$udid" "$app" || { echo install; return 1; }
  # The app in the simulator must hold exactly the public folder prepared for this variant.
  local installed
  installed=$(xcrun simctl get_app_container "$udid" club.yurutore.app app) || { echo app-container; return 1; }
  diff -rq "$app/public" "$installed/public" > /dev/null || { echo installed-public-differs; return 1; }
}

for variant in target fix; do
  for dev in iphone ipad; do
    type=$(field "$dev.id")
    for lang in ja en; do
      name="$variant-$dev-$lang"
      app="$apps/$variant-$lang/App.app"
      echo "== $name $(date -u +%FT%TZ)"
      udid=$(xcrun simctl create "kb-$name" "$type" "$runtime") || { printf '%s\tfailed:create\t-\t-\n' "$name" >> "$runs"; continue; }
      echo "$name $udid" >> "$out/simulators-used.txt"
      if ! step=$(setup "$udid" "$app" | tail -n 1); then
        printf '%s\tfailed:%s\t-\t-\n' "$name" "$step" >> "$runs"
        xcrun simctl shutdown "$udid" > /dev/null 2>&1; xcrun simctl delete "$udid" > /dev/null 2>&1
        continue
      fi
      code=0
      TEST_RUNNER_KB_VARIANT=$variant TEST_RUNNER_KB_DEVICE=$dev TEST_RUNNER_KB_LANG=$lang \
        xcodebuild test-without-building -xctestrun "$xctestrun" -destination "id=$udid" \
        -only-testing:CaptureUITests/KeyboardCheckUITests/testKeyboardAndSafetySheets \
        -resultBundlePath "$out/$name.xcresult" > "$out/$name-xcodebuild.log" 2>&1 || code=$?
      tail -n 30 "$out/$name-xcodebuild.log"
      ecode=0
      xcrun xcresulttool export attachments --path "$out/$name.xcresult" --output-path "$out/attachments-$name" || ecode=$?
      xcrun xcresulttool get test-results summary --path "$out/$name.xcresult" > "$out/$name-summary.json" 2>/dev/null || true
      printf '%s\tok\t%s\t%s\n' "$name" "$code" "$ecode" >> "$runs"
      xcrun simctl shutdown "$udid" > /dev/null 2>&1; xcrun simctl delete "$udid" > /dev/null 2>&1
    done
  done
done
cat "$runs"
