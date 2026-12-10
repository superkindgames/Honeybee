package com.honeybeebaby.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** the "Tap + to log" home-screen widget (drawn by GoldfoxWidgets) */
public class LogWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { GoldfoxWidgets.refresh(c); }
}
