package com.honeybeebaby.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.app.ActivityCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

/** The app's bridge to the Android lock-screen card (same calls as on iPhone). */
@CapacitorPlugin(name = "HoneyNative")
public class HoneyNativePlugin extends Plugin {
    private static boolean asked = false;

    /** items: [{kind:"hub", hub:{…}, quick:{…}}] — shows or updates the card, or removes it when there's nothing to show */
    @PluginMethod
    public void liveSync(PluginCall call) {
        Context ctx = getContext();
        JSObject res = new JSObject();
        try {
            JSArray items = call.getArray("items");
            JSONObject hub = null, quick = null;
            if (items != null) for (int i = 0; i < items.length(); i++) {
                JSONObject it = items.optJSONObject(i);
                if (it != null && "hub".equals(it.optString("kind"))) { hub = it.optJSONObject("hub"); quick = it.optJSONObject("quick"); }
            }
            if (!HoneyLive.canNotify(ctx) && Build.VERSION.SDK_INT >= 33 && !asked && getActivity() != null) {
                asked = true;   // Android 13+: ask once for permission to show the card
                ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7311);
            }
            if (hub != null && quick != null) {
                JSONObject c = new JSONObject(quick.toString());
                c.put("hub", hub);
                c.put("on", true);
                c.put("hubAt", System.currentTimeMillis());   // LIVE-FIX: when the app last gave its own times
                HoneyLive.save(ctx, c);
                HoneyLive.show(ctx, hub);
                res.put("running", 1);
            } else {
                JSONObject c = HoneyLive.config(ctx);
                c.put("on", false); HoneyLive.save(ctx, c);   // keep the family settings for the widgets
                HoneyLive.cancel(ctx);
                GoldfoxWidgets.refresh(ctx);
                res.put("running", 0);
            }
            res.put("enabled", HoneyLive.canNotify(ctx) || !asked);
        } catch (Exception e) {
            res.put("error", String.valueOf(e.getMessage()));
        }
        call.resolve(res);
    }

    /** WIDGET-A: the home-screen widgets get the same times as the lock-screen card, even with the card switched off.
     *  {quick, hub, baby}: what one tap logs and the latest times. The card's own open choices stay as they are. */
    @PluginMethod
    public void widgetSync(PluginCall call) {
        Context ctx = getContext();
        try {
            JSONObject quick = call.getObject("quick"), hub = call.getObject("hub");
            if (quick != null && hub != null) {
                JSONObject c = HoneyLive.config(ctx), old = c.optJSONObject("hub");
                java.util.Iterator<String> it = quick.keys();
                while (it.hasNext()) { String k = it.next(); c.put(k, quick.get(k)); }
                JSONObject h = new JSONObject(hub.toString());
                if (old != null) for (String k : new String[]{"pick", "chosen", "feedType"}) if (old.has(k) && !h.has(k)) h.put(k, old.get(k));
                if (old != null && old.has("cfg") && !h.has("cfg")) h.put("cfg", old.get("cfg"));
                c.put("hub", h);
                c.put("hubAt", System.currentTimeMillis());
                HoneyLive.save(ctx, c);
                GoldfoxWidgets.refresh(ctx, h);
            }
        } catch (Exception e) { /* the widgets keep their last times */ }
        call.resolve();
    }

    /** ANDPUSH: true when this build has Firebase's settings (google-services.json), so it can get a push address */
    @PluginMethod
    public void pushReady(PluginCall call) {
        Context ctx = getContext();
        JSObject r = new JSObject();
        r.put("ok", ctx.getResources().getIdentifier("google_app_id", "string", ctx.getPackageName()) != 0);
        call.resolve(r);
    }

    @PluginMethod
    public void takeAction(PluginCall call) {
        JSObject r = new JSObject();
        r.put("action", "");
        call.resolve(r);
    }

    /** opens Goldfox's notification settings (where the lock-screen card is switched on) */
    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent i;
            if (Build.VERSION.SDK_INT >= 26) {
                i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            } else {
                i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) { /* nothing to open */ }
        call.resolve();
    }

    /* KEEP-A: a protected copy of who this phone is (family link, name, phone ID, sign-in). The web page's own storage can be
       cleared by the system; this copy lives in the app's private settings and puts it back. Cleared by "Delete our family's data". */
    static final String KEEP_PREFS = "hb_keep";
    @PluginMethod
    public void keepSet(PluginCall call) {
        JSObject v = call.getObject("v", new JSObject());
        getContext().getSharedPreferences(KEEP_PREFS, 0).edit().putString("v", v.toString()).commit();
        call.resolve();
    }
    @PluginMethod
    public void keepGet(PluginCall call) {
        JSObject r = new JSObject();
        try {
            android.content.SharedPreferences sp = getContext().getSharedPreferences(KEEP_PREFS, 0);
            JSObject v = new JSObject(sp.getString("v", "{}"));
            if (!sp.contains("v")) {
                // phones from before this existed: the lock-screen card's saved settings know the family, name and phone ID
                JSONObject q = HoneyLive.config(getContext());
                if (!q.optString("family", "").isEmpty()) {
                    v.put("bl.fam", q.optString("family", ""));
                    if (!q.optString("me", "").isEmpty()) v.put("bl.me", q.optString("me", ""));
                    if (!q.optString("dev", "").isEmpty()) v.put("bl.devId", q.optString("dev", ""));
                    r.put("old", true);
                }
            }
            r.put("v", v);
        } catch (Exception e) { r.put("v", new JSObject()); }
        call.resolve(r);
    }
    @PluginMethod
    public void keepClear(PluginCall call) {
        getContext().getSharedPreferences(KEEP_PREFS, 0).edit().putString("v", "{}").commit();   // empty, not missing: the old lock-screen copy isn't used either
        call.resolve();
    }
}
