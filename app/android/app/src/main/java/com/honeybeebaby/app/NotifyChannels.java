package com.honeybeebaby.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.os.Build;

import androidx.core.app.NotificationCompat;

/** Android's notification groups for Goldfox, so each can be switched on or off in Android Settings. */
public class NotifyChannels {
    static final String PING = "goldfox-ping", QUIET = "goldfox-quiet";
    static void make(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel a = new NotificationChannel(PING, "Family updates", NotificationManager.IMPORTANCE_HIGH);
        a.setDescription("When your partner logs something, period heads-ups and contractions");
        a.setLockscreenVisibility(NotificationCompat.VISIBILITY_PRIVATE);
        nm.createNotificationChannel(a);
        NotificationChannel q = new NotificationChannel(QUIET, "Family updates at night", NotificationManager.IMPORTANCE_LOW);
        q.setDescription("The same updates during quiet hours, without sound");
        q.setLockscreenVisibility(NotificationCompat.VISIBILITY_PRIVATE);
        nm.createNotificationChannel(q);
    }
}
