#!/bin/bash
# Makes the four TEST-ONLY simulator apps from the one unsigned simulator build of the target (29b5435):
# <out>/<variant>-<lang>/App.app = that App.app with its public folder replaced by <variants>/<variant>-<lang>.
# Usage: bash assemble-apps.sh <App.app> <target public (ios/App/App/public)> <variants dir> <out dir>
# Checks: the built App.app holds exactly the target public folder; each copy differs from the built App.app only in public/,
# and its public/ is exactly the prepared variant. Simulator builds are unsigned (CODE_SIGNING_ALLOWED=NO), so no signature
# is broken or made; these apps are never signed, uploaded or distributed.
set -euo pipefail
built=$1; target_public=$2; variants=$3; out=$4
[[ -d "$built/public" ]] || { echo "no public folder in $built" >&2; exit 1; }
[[ ! -e "$out" ]] || { echo "output exists: $out" >&2; exit 1; }
diff -r "$built/public" "$target_public" > /dev/null || { echo "the built App.app does not hold the target public folder" >&2; exit 1; }
# Recorded, not required: an ad-hoc seal would no longer match after the swap (the install step then shows whether that matters).
if [[ -e "$built/_CodeSignature" ]]; then echo "note: the simulator build has _CodeSignature (ad-hoc seal); copies are not re-sealed"; else echo "unsigned simulator build (no _CodeSignature)"; fi
for name in target-ja target-en fix-ja fix-en; do
  [[ -d "$variants/$name" ]] || { echo "missing variant $name" >&2; exit 1; }
  dest="$out/$name/App.app"
  mkdir -p "$out/$name"
  cp -R "$built" "$dest"
  rm -rf "$dest/public"
  cp -R "$variants/$name" "$dest/public"
  diff -r "$dest/public" "$variants/$name" > /dev/null || { echo "$name: public folder not as prepared" >&2; exit 1; }
  diff -rq -x public "$dest" "$built" > /dev/null || { echo "$name: App.app differs outside public/" >&2; exit 1; }
  echo "$name: $(find "$dest/public" -type f | wc -l | tr -d ' ') files in public"
done
