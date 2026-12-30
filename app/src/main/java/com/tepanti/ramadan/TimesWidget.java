package com.tepanti.ramadan;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** হোম স্ক্রিনের উইজেট: সাহরি, ইফতার ও পরের ওয়াক্ত */
public final class TimesWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        m.updateAppWidget(ids, build(c));
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m == null) return;
        ComponentName me = new ComponentName(c, TimesWidget.class);
        if (m.getAppWidgetIds(me).length > 0) m.updateAppWidget(me, build(c));
    }

    static RemoteViews build(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        Plan p = Store.plan(c);
        String[] s = p == null ? null : p.widget(System.currentTimeMillis());
        if (s == null) s = new String[]{"রমজান ২০২৭", "সাহরি", "–", "ইফতার", "–", "অ্যাপ খুলে জেলা বাছুন"};
        int[] id = {R.id.w_head, R.id.w_l1, R.id.w_t1, R.id.w_l2, R.id.w_t2, R.id.w_next};
        for (int i = 0; i < id.length; i++) v.setTextViewText(id[i], s[i]);
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(c, 7, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return v;
    }
}
