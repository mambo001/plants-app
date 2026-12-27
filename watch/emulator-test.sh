#!/usr/bin/env bash
# Installs the app on a watch emulator and checks its screens, online and
# offline. Not for a real watch: airplane mode cuts its adb connection.
# Usage: emulator-test.sh <apk> <folder for screenshots>
set -euo pipefail
apk=$1
out=$2
app=io.github.mambo001.plants
mkdir -p "$out"

# Waits until the screen shows a text and saves a screenshot, or fails.
expect() {
  local text=$1 name=$2 screen=""
  for _ in $(seq 1 20); do
    screen=$(adb exec-out uiautomator dump /dev/tty 2>/dev/null || true)
    if grep -qF "$text" <<<"$screen"; then
      echo "ok: $name shows $text"
      adb exec-out screencap -p >"$out/$name.png"
      return
    fi
    sleep 2
  done
  echo "$name never showed: $text"
  echo "$screen"
  adb exec-out screencap -p >"$out/$name-failed.png"
  adb logcat -d -s Plants:W AndroidRuntime:E | tail -40
  return 1
}

open_app() {
  adb shell am force-stop "$app"
  adb shell am start -W -n "$app/.MainActivity" >/dev/null
}

search() {
  adb shell am start -W -n "$app/.MainActivity" \
    -a com.google.android.gms.actions.SEARCH_ACTION --es query "$1" >/dev/null
}

adb install -r "$apk"
# The app listens when it opens, and shows its list when nobody speaks.
adb shell pm grant "$app" android.permission.RECORD_AUDIO

# The charging screen would cover the app, and so would the screen turning off.
adb shell dumpsys battery unplug
adb shell settings put system screen_off_timeout 1800000
adb shell svc wifi enable
adb shell svc data enable
for i in $(seq 1 30); do
  if adb shell dumpsys connectivity | grep "NetworkAgentInfo" | grep -q "VALIDATED"; then
    echo "ok: online"
    break
  fi
  if [ "$i" = 30 ]; then
    echo "The emulator has no internet:"
    adb shell dumpsys connectivity | grep -E "NetworkAgentInfo|Active default" | cut -c1-400 || true
    adb shell dumpsys wifi | grep -E "^Wi-Fi is|mWifiInfo" | cut -c1-300 || true
    exit 1
  fi
  sleep 2
done
adb shell input keyevent KEYCODE_WAKEUP

open_app
expect "Say a plant" home
search kamatis
expect "Tomato" plant
search bean
expect "Which one?" several
search xyz
expect "No plant found" nothing

adb shell cmd connectivity airplane-mode enable
trap 'adb shell cmd connectivity airplane-mode disable' EXIT
open_app
expect "Say a plant" offline-home
search carrot
expect "Karot" offline-plant
