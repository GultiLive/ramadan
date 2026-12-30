package com.tepanti.ramadan;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

/** পরের একটা অ্যালার্ম বসানো আর সময় হলে নোটিফিকেশন দেখানো */
final class Alarms {
    static final String FIRE = "com.tepanti.ramadan.FIRE";
    static final String CH_AZAN = "azan", CH_IFTAR = "iftar", CH_SAHRI = "sahri";
    private static final long LATE = 20 * 60000L; // এর বেশি দেরি হলে আর দেখাই না

    private Alarms() {
    }

    static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(channel(c, CH_AZAN, "আজান", "পাঁচ ওয়াক্তের আজানের সময়", R.raw.tone, AudioAttributes.USAGE_NOTIFICATION));
        nm.createNotificationChannel(channel(c, CH_IFTAR, "ইফতার", "ইফতারের সময় হলে", R.raw.tone, AudioAttributes.USAGE_NOTIFICATION));
        nm.createNotificationChannel(channel(c, CH_SAHRI, "সাহরির অ্যালার্ম", "সাহরির জন্য জাগানো", R.raw.sahri, AudioAttributes.USAGE_ALARM));
    }

    private static NotificationChannel channel(Context c, String id, String name, String about, int sound, int usage) {
        NotificationChannel ch = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription(about);
        ch.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/" + sound),
                new AudioAttributes.Builder().setUsage(usage).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        ch.enableVibration(true);
        ch.setVibrationPattern(CH_SAHRI.equals(id) ? new long[]{0, 500, 400, 500, 400, 500} : new long[]{0, 250, 180, 250});
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        return ch;
    }

    static boolean canExact(Context c) {
        return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    /** after এর পরের ঘটনার জন্য অ্যালার্ম। একবারে একটাই থাকে, বাজলে পরেরটা বসে। */
    static void schedule(Context c, long after) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        Intent i = new Intent(c, AlarmReceiver.class).setAction(FIRE);
        Plan p = Store.plan(c);
        Plan.Event e = p == null ? null : p.next(after, Store.azan(c), Store.iftar(c), Store.sahri(c));
        if (e != null) i.putExtra("at", e.at).putExtra("kind", e.kind).putExtra("day", e.day).putExtra("minute", e.minute);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (e == null) return;
        try {
            if (canExact(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, e.at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, e.at, pi);
        } catch (SecurityException x) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, e.at, pi);
        }
    }

    static void fire(Context c, Intent i) {
        long at = i.getLongExtra("at", 0), now = System.currentTimeMillis();
        Plan p = Store.plan(c);
        String kind = i.getStringExtra("kind");
        if (p != null && kind != null && now - at < LATE) {
            Plan.Event e = new Plan.Event(at, kind, i.getIntExtra("day", 0), i.getIntExtra("minute", 0));
            if (p.times(e.day) != null) show(c, p, e);
        }
        schedule(c, Math.max(at, now - LATE));
    }

    static void show(Context c, Plan p, Plan.Event e) {
        String[] m = p.message(e);
        String ch = "iftar".equals(e.kind) ? CH_IFTAR : "sahri".equals(e.kind) ? CH_SAHRI : CH_AZAN;
        notify(c, ch, m[0], m[1], m[2], "sahri".equals(e.kind));
    }

    static void notify(Context c, String channel, String title, String text, String page, boolean insist) {
        channels(c);
        Intent open = new Intent(c, MainActivity.class).putExtra("page", page).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, page.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(0xFFB35300)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setCategory(insist ? Notification.CATEGORY_ALARM : Notification.CATEGORY_REMINDER)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(pi)
                .setAutoCancel(true)
                .setShowWhen(true)
                .setTimeoutAfter(insist ? 3 * 60000L : 60 * 60000L)
                .build();
        if (insist) n.flags |= Notification.FLAG_INSISTENT; // সাড়া না দেওয়া পর্যন্ত বাজবে, সর্বোচ্চ ৩ মিনিট
        try {
            c.getSystemService(NotificationManager.class).notify(insist ? 2 : 1, n);
        } catch (SecurityException ignored) {
        }
    }
}
