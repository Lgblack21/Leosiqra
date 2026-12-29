#!/usr/bin/env bash
set -euo pipefail

manifes=app/src/main/AndroidManifest.xml
cp "$manifes" /tmp/manifes-baru.xml
sed -i '/_filter_types/d' "$manifes"
./gradlew --no-daemon :app:assembleDebug
cp /tmp/manifes-baru.xml "$manifes"
adb install -r -t app/build/outputs/apk/debug/app-debug.apk
adb shell cmd notification allow_listener com.leosiqra.app/com.leosiqra.app.NotifBankListener

(while sleep 15; do adb emu sms send 5550100 "Kode OTP 482913 untuk transfer Rp99.000" >/dev/null 2>&1 || true; done) &
sms=$!
trap 'kill "$sms" 2>/dev/null || true; adb logcat -d -s UjiSaringan:I | tail -80 || true' EXIT
trap 'grep -rh -A40 "<failure" app/build/outputs/androidTest-results --include="TEST*.xml" | cut -c1-240 | head -80 || true; adb shell dumpsys connectivity | grep -m6 -E "Active default|NetworkAgentInfo" | cut -c1-300 || true; adb logcat -d -t 3000 | grep -E "Capacitor|chromium|leosiqra|ANR" | tail -80 | cut -c1-240 || true' ERR

./gradlew --no-daemon :app:connectedDebugAndroidTest \
  -Pandroid.testInstrumentationRunnerArguments.class=com.leosiqra.app.NotifBankListenerTest,com.leosiqra.app.AplikasiTest \
  -Pandroid.testInstrumentationRunnerArguments.timeout_msec=240000
