#!/bin/bash
set -euo pipefail
node audit.cjs
node --test proof.test.cjs
npm ci --ignore-scripts --no-audit --no-fund
plutil -lint ios/App/App/Info.plist ios/App/App/PrivacyInfo.xcprivacy
out=$(mktemp -d)
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath "$out" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
app="$out/Build/Products/Release-iphonesimulator/App.app"
test "$(plutil -extract CFBundleIdentifier raw "$app/Info.plist")" = club.yuruippo.transferlab
test ! -e "$app/_CodeSignature"
test ! -e "$app/embedded.mobileprovision"
test "$(find "$app/public" -type f | wc -l | tr -d " ")" = 4
for name in bridge.js lab.js probe.js index.html; do cmp "$app/public/$name" "ios/App/App/public/$name"; done
echo "Unsigned simulation build passed"
