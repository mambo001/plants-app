#!/usr/bin/env bash
# Installs the app on a watch emulator and checks it online and offline.
# Usage: emulator-test.sh <apk> <folder for screenshots>
set -euo pipefail
apk=$1
out=$2
app=io.github.mambo001.plants
mkdir -p "$out"

# Waits until the screen shows a text, or fails with what it does show.
expect() {
  local screen=""
  for _ in $(seq 1 20); do
    screen=$(adb exec-out uiautomator dump /dev/tty 2>/dev/null || true)
    if grep -qF "$1" <<<"$screen"; then
      echo "ok: $1"
      return
    fi
    sleep 2
  done
  echo "The screen never showed: $1"
  echo "$screen"
  adb logcat -d -t 200 | grep -E "Plants|AndroidRuntime" || true
  return 1
}

open_app() {
  adb shell am force-stop "$app"
  adb shell am start -W -n "$app/.MainActivity"
}

adb install "$apk"

open_app
expect "from the site"
expect "Carrot / Karot"
adb exec-out screencap -p >"$out/online.png"

adb shell cmd connectivity airplane-mode enable
sleep 3
open_app
expect "saved copy"
adb exec-out screencap -p >"$out/offline.png"
