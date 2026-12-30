package com.tepanti.ramadan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** সময় হলে, ফোন চালু হলে, ঘড়ি বা টাইমজোন বদলালে, অ্যাপ আপডেট হলে */
public final class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (Alarms.FIRE.equals(i.getAction())) Alarms.fire(c, i);
        else Alarms.schedule(c, System.currentTimeMillis());
        TimesWidget.refresh(c);
    }
}
