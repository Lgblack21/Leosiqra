#!/usr/bin/env bash
set -euo pipefail
GAGAL=0
gagal() { echo "::error::$1"; GAGAL=1; }

APP=com.leosiqra.app
KERJA="${RUNNER_TEMP:-/tmp}/uji-ios"
mkdir -p "$KERJA"

xcodebuild build -quiet \
  -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$KERJA/dd" CODE_SIGNING_ALLOWED=NO

HP="$(xcrun simctl list devices available -j | python3 -c '
import json, sys
semua = json.load(sys.stdin)["devices"]
for runtime in sorted((r for r in semua if "iOS" in r), key=lambda r: [int(x) for x in r.rsplit("iOS-", 1)[1].split("-")], reverse=True):
    for d in semua[runtime]:
        if d["name"].startswith("iPhone"):
            print(d["udid"]); sys.exit()
')"
xcrun simctl boot "$HP"
xcrun simctl bootstatus "$HP" -b > /dev/null
xcrun simctl install "$HP" "$KERJA/dd/Build/Products/Debug-iphonesimulator/App.app"

potret() {
  xcrun simctl io "$HP" screenshot "$KERJA/$1.png" > /dev/null 2>&1
  sips -Z 700 -s format jpeg -s formatOptions 45 "$KERJA/$1.png" --out "$KERJA/$1.jpg" > /dev/null
  echo "::group::Potret $1"
  echo "MULAI-POTRET $1"
  base64 -i "$KERJA/$1.jpg" | fold -w 4000
  echo "SELESAI-POTRET $1"
  echo "::endgroup::"
}

buka() {
  xcrun simctl terminate "$HP" "$APP" > /dev/null 2>&1 || true
  SIMCTL_CHILD_NSUnbufferedIO=YES xcrun simctl launch --console-pty "$HP" "$APP" > "$KERJA/log-$1.txt" 2>&1 < /dev/null &
  local pemantau=$!
  sleep "$2"
  potret "$1"
  xcrun simctl terminate "$HP" "$APP" > /dev/null 2>&1 || true
  wait "$pemantau" || true
  echo "Log $1:"; grep -v "To Native -> *Console" "$KERJA/log-$1.txt" | cut -c1-240 | tail -40 || true
}

echo "127.0.0.1 www.leosiqra.com leosiqra.com" | sudo tee -a /etc/hosts > /dev/null
sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder || true
sleep 3
buka 1-tanpa-internet 20
grep -q "failed provisional navigation" "$KERJA/log-1-tanpa-internet.txt" || gagal "Percobaan tanpa internet malah tersambung"
grep -q "SplashScreen hide" "$KERJA/log-1-tanpa-internet.txt" || gagal "Halaman galat tidak terbuka di iPhone"

sudo sed -i '' '/www.leosiqra.com/d' /etc/hosts
sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder || true
sleep 3
buka 2-dengan-internet 45
grep -q "WebView loaded" "$KERJA/log-2-dengan-internet.txt" || gagal "Aplikasi iPhone tidak memuat leosiqra.com"
if grep -q "failed provisional navigation" "$KERJA/log-2-dengan-internet.txt"; then gagal "Navigasi gagal padahal ada internet"; fi

echo "127.0.0.1 www.leosiqra.com leosiqra.com" | sudo tee -a /etc/hosts > /dev/null
sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder || true
sleep 3
buka 3-pernah-dibuka-lalu-tanpa-internet 25
exit "$GAGAL"
