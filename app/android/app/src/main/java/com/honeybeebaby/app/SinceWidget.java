package com.honeybeebaby.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** the "Since last" home-screen widget (drawn by GoldfoxWidgets) */
public class SinceWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { GoldfoxWidgets.refresh(c); }
}
