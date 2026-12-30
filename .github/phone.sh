#!/bin/bash
# ভার্চুয়াল ফোনে অ্যাপ চালিয়ে ছবি তোলা ও ক্র্যাশ খোঁজা
P=com.tepanti.ramadan.test
A=$P/com.tepanti.ramadan.MainActivity
mkdir -p shots
adb install -r apk/*.apk
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb logcat -c
shot() { adb exec-out screencap -p > "shots/$1.png"; }
go() { adb shell am force-stop $P; adb shell "am start -W -n $A --es query '$2' --es page '$3'"; sleep 6; shot "$1"; }
go 1-first '' aj
go 2-home 'jela=dhaka&bellAsked=1&now=2027-02-20T17:10' aj
go 3-night 'jela=sylhet&bellAsked=1&now=2027-03-05T21:00' aj
go 4-calendar 'jela=dhaka&bellAsked=1&now=2027-02-20T17:10' calendar
go 5-kibla 'jela=dhaka&bellAsked=1&now=2027-02-20T15:10' kibla
go 6-dua 'jela=dhaka&bellAsked=1' dua-iftar
adb shell input keyevent KEYCODE_BACK; sleep 2; shot 7-after-back
# নোটিফিকেশন: ফোনের ঘড়ি আজানের ঠিক আগে নিয়ে যাওয়া
go 8-now 'jela=dhaka&bellAsked=1' aj
adb shell dumpsys alarm | grep -A4 "$P" > shots/alarms.txt
adb root; sleep 3
NEXT=$(adb shell dumpsys alarm | grep -A6 "tag=\*walarm\*:com.tepanti.ramadan.FIRE" | grep -o 'origWhen=[0-9: .-]*' | head -1 | cut -d= -f2)
echo "next: $NEXT" >> shots/alarms.txt
if [ -n "$NEXT" ]; then
  T=$(( $(adb shell "date -d '${NEXT%.*}' +%s" | tr -d '\r') - 4 ))
  adb shell input keyevent KEYCODE_HOME
  adb shell "date @$T" ; sleep 12
  adb shell cmd statusbar expand-notifications; sleep 2; shot 9-notification
  adb shell dumpsys notification --noredact | grep -E "android.title|android.text=" >> shots/alarms.txt
fi
adb logcat -d -v brief | grep -E "FATAL|AndroidRuntime|chromium.*(CONSOLE|Error)" > shots/log.txt
wc -l shots/log.txt
