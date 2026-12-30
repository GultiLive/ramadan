#!/bin/bash
# ভার্চুয়াল ফোনে অ্যাপ চালিয়ে ছবি তোলা ও ক্র্যাশ খোঁজা
P=com.tepanti.ramadan.test
A=$P/com.tepanti.ramadan.MainActivity
mkdir -p shots
adb install -r apk/*.apk
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell appops set $P SCHEDULE_EXACT_ALARM allow
adb shell dumpsys webviewupdate | grep -i "current webview" > shots/info.txt
adb logcat -c
shot() { adb exec-out screencap -p > "shots/$1.png"; }
focus() { echo "$1: $(adb shell dumpsys window | grep mCurrentFocus)" >> shots/info.txt; }
go() { adb shell am force-stop $P; adb shell "am start -W -n $A --es query '$2' --es page '$3'" | grep TotalTime >> shots/info.txt; sleep "${4:-8}"; shot "$1"; }
go 1-first '' aj 5
sleep 12; shot 1b-first-later
go 2-home 'jela=dhaka&bellAsked=1&now=2027-02-20T17:10' aj
go 3-night 'jela=sylhet&mode=kuasha&bellAsked=1&now=2027-03-05T21:00' aj
adb emu sensor set acceleration 0:0:9.81; adb emu sensor set magnetic-field 0:22:-40
go 5-kibla 'jela=dhaka&mode=auto&bellAsked=1&now=2027-02-20T15:10' kibla
for n in 1 2 3; do
  go 6-dua-$n 'jela=dhaka&bellAsked=1' dua-iftar; focus dua-$n
done
adb shell input keyevent KEYCODE_BACK; sleep 6; shot 7-back-once; focus back-once
adb shell input keyevent KEYCODE_BACK; sleep 3; focus back-twice
adb logcat -b all -d -v time | grep -i -E "ramadan|Fatal signal|DEBUG  |lowmemorykiller|crash" | grep -v -E "wm_task|dex2oat|PackageManager" | tail -400 > shots/events.txt
# নোটিফিকেশন: ফোনের ঘড়ি এগিয়ে দিয়ে দেখা (সময় UTC, বাংলাদেশ ৬ ঘণ্টা এগিয়ে)
go 8-now 'jela=dhaka&bellAsked=1' aj
adb root; sleep 4
adb shell input keyevent KEYCODE_HOME
at() { adb shell "date $1"; sleep 20; adb shell dumpsys notification --noredact | grep -A60 "pkg=$P" | grep -E "android.title|android.text=" | sort -u | sed "s/^/$1 /" >> shots/info.txt; }
at 021922252027.55; adb shell cmd statusbar expand-notifications; sleep 2; shot 9-sahri; adb shell cmd statusbar collapse
at 022011572027.55
at 022013132027.55
at 022813062027.50
adb shell dumpsys alarm | grep -A2 "walarm.*ramadan.FIRE" >> shots/info.txt
adb logcat -d -v brief | grep -E "FATAL|E/AndroidRuntime|CONSOLE" > shots/log.txt
cat shots/info.txt
