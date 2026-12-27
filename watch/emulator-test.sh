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
  adb logcat -d -t 400 | grep -E "Plants|AndroidRuntime" || true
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

# The charging screen would cover the app, and so would the screen turning off.
adb shell dumpsys battery unplug
adb shell settings put system screen_off_timeout 1800000
sleep 5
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
