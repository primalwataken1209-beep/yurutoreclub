#!/bin/bash
# Runs the keyboard check (KeyboardCheckUITests) once per variant, device and language, each on a fresh simulator with the
# software keyboard (no hardware keyboard connected). Order: the fix (2f047a1) first, then the target (29b5435):
#   fix-iphone-ja fix-iphone-en fix-ipad-ja fix-ipad-en target-iphone-ja target-iphone-en target-ipad-ja target-ipad-en
# Usage: bash run-keyboard.sh <apps dir with <variant>-<lang>/App.app> <.xctestrun> <simulators.json> <out dir>
# Seven decided runs are not run again: the 4 fix runs (passes of runs 48548034386, 48563565674, 48924058502) and the
# old-build runs target-iphone-ja, target-iphone-en (expected-fail-zoom) and target-ipad-ja (passed-no-zoom) of run
# 48927811379, fixed below, kept in reused/ with their ledger reused/reused.json; they are copied and judged like a run and
# accepted only as their pinned category (see evaluate.cjs), so only target-ipad-en is executed. A missing or invalid ledger
# stops the check; it never falls back to running those seven.
# Stops at the first unexpected failure (no retry): a setup step, the attachment export, or a run that evaluate.cjs --one
# does not accept (fix: anything but "pass"; target: anything but "expected-fail-zoom" or "passed-no-zoom"). The only failure
# it goes on after is the old build's measured zoom defect. Every run that ran is recorded in <out>/runs.tsv as
#   name  setup(ok|failed:<step>)  xcodebuild exit  attachments export exit
# and its evidence is kept; the workflow's later steps (network record, judge, upload) run in any case (if: always()).
set -uo pipefail
apps=$1; xctestrun=$2; picks=$3; out=$4
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$out"
runs="$out/runs.tsv"
printf 'name\tsetup\txcodebuild_exit\texport_exit\n' > "$runs"
field() { node -e 'const j=require(process.argv[1]);const v=process.argv[2].split(".").reduce((o,k)=>o[k],j);process.stdout.write(String(v))' "$picks" "$1"; }
runtime=$(field runtime.id) || { echo "cannot read $picks" >&2; exit 1; }
stop() { echo "STOPPED at $1: $2" | tee "$out/stopped.txt" >&2; cat "$runs"; exit 1; }

# The Simulator's own preference: no hardware keyboard, so a focused field brings up the software keyboard.
defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false || stop all hw-keyboard-pref

setup() { # setup <udid> <app>; the last line printed names the failed step
  local udid=$1 app=$2
  defaults write com.apple.iphonesimulator DevicePreferences -dict-add "$udid" \
    '<dict><key>ConnectHardwareKeyboard</key><false/></dict>' || { echo hw-keyboard-pref; return 1; }
  xcrun simctl boot "$udid" >&2 || { echo boot; return 1; }
  xcrun simctl bootstatus "$udid" -b > /dev/null || { echo bootstatus; return 1; }
  # Software keyboard on first use: no swipe-typing introduction over the keys, no autocorrection or capitals in "test".
  xcrun simctl spawn "$udid" defaults write com.apple.Preferences DidShowContinuousPathIntroduction -bool true || { echo kb-intro-pref; return 1; }
  xcrun simctl spawn "$udid" defaults write com.apple.Preferences KeyboardAutocorrection -bool false || { echo kb-autocorrect-pref; return 1; }
  xcrun simctl spawn "$udid" defaults write com.apple.Preferences KeyboardAutocapitalization -bool false || { echo kb-capitals-pref; return 1; }
  xcrun simctl install "$udid" "$app" >&2 || { echo install; return 1; }
  # The app in the simulator must hold exactly the public folder prepared for this variant.
  local installed
  installed=$(xcrun simctl get_app_container "$udid" club.yurutore.app app) || { echo app-container; return 1; }
  diff -rq "$app/public" "$installed/public" > /dev/null || { echo installed-public-differs; return 1; }
}
# Fixed set (same as REUSED_FIXED in evaluate.cjs): these seven runs are taken from reused/ and are never run here. If the
# ledger or its files are missing, not valid JSON, list a run twice or another set, or do not match their hashes, the check
# stops (before any run, and again at the run); there is no fallback to running them.
REUSED_RUNS=" fix-iphone-ja fix-iphone-en fix-ipad-ja fix-ipad-en target-iphone-ja target-iphone-en target-ipad-ja "
for n in $REUSED_RUNS; do
  node "$here/evaluate.cjs" --reused-exits "$n" > /dev/null || stop "$n" "reuse ledger or its files not valid (no fallback to running it)"
done
cleanup() { xcrun simctl shutdown "$1" > /dev/null 2>&1; xcrun simctl delete "$1" > /dev/null 2>&1; }

for variant in fix target; do
  for dev in iphone ipad; do
    type=$(field "$dev.id") || stop "$variant-$dev" simulator-type
    for lang in ja en; do
      name="$variant-$dev-$lang"
      app="$apps/$variant-$lang/App.app"
      echo "== $name $(date -u +%FT%TZ)"
      # A run of the fixed reused set is not run again: its recorded result files are copied and judged (hashes, exits,
      # same rules, pass only) by evaluate.cjs --one like any other run; any problem stops here, never a fallback to a run.
      if [[ $REUSED_RUNS == *" $name "* ]]; then
        exits=$(node "$here/evaluate.cjs" --reused-exits "$name") || stop "$name" "reuse ledger or its files not valid (no fallback to running it)"
        mkdir -p "$out/attachments-$name"
        cp "$here/reused/attachments-$name"/* "$out/attachments-$name/" || stop "$name" "reused files missing"
        printf '%s\treused\t%s\n' "$name" "$exits" >> "$runs"
        echo "$name reused" >> "$out/simulators-used.txt"
        node "$here/evaluate.cjs" --one "$name" "$out" | tee -a "$out/per-run.txt" || stop "$name" "reused result not accepted (see per-run.txt)"
        continue
      fi
      udid=$(xcrun simctl create "kb-$name" "$type" "$runtime") || { printf '%s\tfailed:create\t-\t-\n' "$name" >> "$runs"; stop "$name" create; }
      echo "$name $udid" >> "$out/simulators-used.txt"
      if ! step=$(setup "$udid" "$app" | tail -n 1); then
        printf '%s\tfailed:%s\t-\t-\n' "$name" "$step" >> "$runs"
        cleanup "$udid"
        stop "$name" "setup $step"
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
      cleanup "$udid"
      (( ecode == 0 )) || stop "$name" "attachment export exit $ecode"
      # Go on only after a result evaluate.cjs accepts for this variant (the old build's zoom defect is the one allowed failure).
      node "$here/evaluate.cjs" --one "$name" "$out" | tee -a "$out/per-run.txt" || stop "$name" "result not accepted (see per-run.txt)"
    done
  done
done
cat "$runs"
