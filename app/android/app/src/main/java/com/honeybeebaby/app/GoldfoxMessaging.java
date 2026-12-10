package com.honeybeebaby.app;

import androidx.annotation.NonNull;

import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;

import org.json.JSONObject;

import java.util.Map;

/**
 * Pushes from the family program (Firebase Cloud Messaging, the Android twin of Apple's push).
 * Partner pings, period heads-ups, contractions and feedback are normal notifications: Android shows them itself.
 * A quiet one carrying "gf" (the family's latest times) updates the lock-screen card and the widgets,
 * so the other parent's entries show up here without opening the app (LIVE-B + WIDGET-B on iPhone).
 */
public class GoldfoxMessaging extends MessagingService {
    @Override
    public void onMessageReceived(@NonNull RemoteMessage m) {
        Map<String, String> d = m.getData();
        String gf = d == null ? null : d.get("gf");
        if (gf != null && m.getNotification() == null) {
            try {
                JSONObject o = new JSONObject(gf), now = o.optJSONObject("now");
                if (now != null) HoneyLive.mergeNow(getApplicationContext(), now, o.optString("flash", ""), o.optString("kind", ""));
            } catch (Exception ignored) { /* a bad message never stops the app */ }
            return;
        }
        super.onMessageReceived(m);   // a normal notification: the app hears about it if it's open
    }
}
