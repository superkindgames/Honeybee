package com.honeybeebaby.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.text.DateFormat;
import java.util.Date;

/**
 * WIDGET-A on Android: the two home-screen widgets, drawn from the same saved card data as the lock screen.
 * "Since last" (small): time since the last feed, wake-up and diaper, or the gold sleeping box.
 * "Tap + to log" (wide): Pump · Diaper · Feed · Sleep tiles that log straight away, like the lock screen.
 * Times count up on their own, so the widgets are only redrawn when something changes.
 */
public class GoldfoxWidgets {

    /** redraw every Goldfox widget on the home screen (cheap: nothing happens when none are placed) */
    static void refresh(Context c) { refresh(c, null); }
    static void refresh(Context c, JSONObject hub) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            if (m == null) return;
            int[] since = m.getAppWidgetIds(new ComponentName(c, SinceWidget.class));
            int[] log = m.getAppWidgetIds(new ComponentName(c, LogWidget.class));
            if (since.length == 0 && log.length == 0) return;
            if (hub == null) hub = HoneyLive.config(c).optJSONObject("hub");
            if (hub == null) hub = new JSONObject();
            if (since.length > 0) m.updateAppWidget(since, since(c, hub));
            if (log.length > 0) m.updateAppWidget(log, log(c, hub));
        } catch (Exception ignored) { /* a widget never stops the app */ }
    }

    static String clock(long ms) { return DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(ms)); }

    /** a counting-up time since `at`, or "–" when it hasn't happened yet */
    static void since(Context c, RemoteViews v, String k, long at) {
        int cid = HoneyLive.id(c, "c_" + k), did = HoneyLive.id(c, "d_" + k);
        if (at > 0) {
            v.setViewVisibility(cid, View.VISIBLE); v.setViewVisibility(did, View.GONE);
            v.setChronometer(cid, HoneyLive.base(at), null, true);
        } else {
            v.setViewVisibility(cid, View.GONE); v.setViewVisibility(did, View.VISIBLE);
        }
    }

    static RemoteViews since(Context c, JSONObject h) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_since);
        v.setOnClickPendingIntent(R.id.w_root, HoneyLive.openApp(c));
        boolean ok = h.length() > 0;
        long sleepAt = HoneyLive.num(h, "sleepAt");
        v.setViewVisibility(R.id.w_empty, ok ? View.GONE : View.VISIBLE);
        for (String k : new String[]{"feed", "nap", "diaper"}) v.setViewVisibility(HoneyLive.id(c, "r_" + k), ok ? View.VISIBLE : View.GONE);
        if (!ok) { v.setViewVisibility(R.id.w_sleep, View.GONE); return v; }
        v.setTextViewText(R.id.w_head, sleepAt > 0 ? "SLEEPING" : "SINCE LAST");
        since(c, v, "feed", HoneyLive.num(h, "feedAt"));
        if (sleepAt > 0) {
            v.setViewVisibility(R.id.w_sleep, View.VISIBLE);
            v.setChronometer(R.id.c_sleep, HoneyLive.base(sleepAt), null, true);
            v.setTextViewText(R.id.n_feed, "Feed");
            v.setViewVisibility(R.id.r_nap, View.GONE); v.setViewVisibility(R.id.r_diaper, View.GONE);
        } else {
            v.setViewVisibility(R.id.w_sleep, View.GONE);
            String fl = HoneyLive.str(h, "feedLbl"), dl = HoneyLive.str(h, "diaperLbl");
            v.setTextViewText(R.id.n_feed, fl != null ? fl : "Feed");
            since(c, v, "nap", HoneyLive.num(h, "wakeAt"));
            v.setTextViewText(R.id.n_nap, "Awake");
            since(c, v, "diaper", HoneyLive.num(h, "diaperAt"));
            v.setTextViewText(R.id.n_diaper, dl != null ? dl : "Diaper");
        }
        return v;
    }

    static RemoteViews log(Context c, JSONObject h) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_log);
        boolean ok = h.length() > 0;   // until the app has been opened once, every tile just opens it
        v.setOnClickPendingIntent(R.id.w_open, HoneyLive.openApp(c));
        v.setOnClickPendingIntent(R.id.w_root, HoneyLive.openApp(c));
        long sleepAt = HoneyLive.num(h, "sleepAt");
        String[][] T = {{"pump", "pumpAt", "pump"}, {"diaper", "diaperAt", "diaper"}, {"feed", "feedAt", "feed"}};
        for (String[] t : T) {
            since(c, v, t[0], HoneyLive.num(h, t[1]));
            v.setOnClickPendingIntent(HoneyLive.id(c, "t_" + t[0]), ok ? HoneyLive.tap(c, t[2]) : HoneyLive.openApp(c));
        }
        if (sleepAt > 0) {   // SLEEPGOLD-A: the running sleep is a deep gold box; tapping it ends the sleep
            v.setInt(R.id.t_nap, "setBackgroundResource", R.drawable.w_sleep);
            v.setImageViewResource(R.id.i_nap, R.drawable.goldie_sleepy_round);
            v.setInt(R.id.i_nap, "setBackgroundResource", 0);
            v.setViewPadding(R.id.i_nap, 0, 0, 0, 0);
            v.setViewVisibility(R.id.c_nap, View.VISIBLE); v.setViewVisibility(R.id.d_nap, View.GONE);
            v.setChronometer(R.id.c_nap, HoneyLive.base(sleepAt), null, true);
            v.setTextViewText(R.id.n_nap, "Sleeping · woke up ›");
            v.setTextColor(R.id.n_nap, 0xFFFFFFFF);
            v.setViewVisibility(R.id.p_nap, View.GONE);
            v.setOnClickPendingIntent(R.id.t_nap, ok ? HoneyLive.tap(c, "sleep:wake") : HoneyLive.openApp(c));
        } else {
            since(c, v, "nap", HoneyLive.num(h, "wakeAt"));
            v.setOnClickPendingIntent(R.id.t_nap, ok ? HoneyLive.tap(c, "sleep:start") : HoneyLive.openApp(c));
        }
        long nf = HoneyLive.num(h, "napFrom"), nt = HoneyLive.num(h, "napTo"), now = System.currentTimeMillis();
        if (sleepAt == 0 && nf > 0 && nt > now) {   // the next nap (the app's estimate), as on iPhone
            v.setTextViewText(R.id.w_nap, now >= nf ? "Sleepy window now · until " + clock(nt) : "Sleepy window " + clock(nf) + " – " + clock(nt));
            v.setViewVisibility(R.id.w_nap, View.VISIBLE);
        }
        return v;
    }
}
