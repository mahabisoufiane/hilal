#!/bin/bash
# Smoke test on an emulator: does the adhan get scheduled and played?
set -x
A=ma.hilal.app
adb root; adb wait-for-device; sleep 3
adb install -g app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n $A/.MainActivity
sleep 25
echo "=== scheduled alarms"; adb shell dumpsys alarm | grep -A3 "$A" | head -30
echo "=== play now (same path as the test button)"
adb shell am start-foreground-service -n $A/.AdhanService --es voice makkah --es title Test
sleep 6
adb shell dumpsys audio | grep -iE "state:started|USAGE_ALARM" | head
adb shell dumpsys activity services $A | grep -iE "ServiceRecord|isForeground"
echo "=== log"; adb logcat -d | grep -E "Hilal|AndroidRuntime|$A|MediaPlayer" | tail -40
adb shell am stopservice -n $A/.AdhanService
echo "=== real alarm with the app in the background"
AT=$(adb shell cat /data/data/$A/shared_prefs/alarms.xml | grep -oE 'at&quot;:[0-9]+' | head -1 | grep -oE '[0-9]+$')
adb shell input keyevent KEYCODE_HOME; sleep 3; adb shell am kill $A
adb logcat -c
adb shell settings put global auto_time 0
adb shell date @$((AT/1000-20))
sleep 45
adb shell date
adb shell dumpsys activity services $A | grep -iE "ServiceRecord|isForeground"
adb shell dumpsys audio | grep -iE "state:started" | head
echo "=== log"; adb logcat -d | grep -E "Hilal|AndroidRuntime|$A" | tail -40
true
