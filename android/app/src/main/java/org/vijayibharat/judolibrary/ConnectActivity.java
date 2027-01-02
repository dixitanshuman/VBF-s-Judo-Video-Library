package org.vijayibharat.judolibrary;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.widget.Toast;

/** Opened by the settings page as vbfjudo://widget?key=… It saves the key and offers to place the widget. */
public class ConnectActivity extends Activity {
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        Uri link = getIntent().getData();
        String key = link == null ? null : link.getQueryParameter("key");
        if (key != null && key.matches("[A-Za-z0-9_-]{20,100}")) {
            new Library(this).connect(key);
            TurntableWidget.refreshAll(this);
            AppWidgetManager widgets = AppWidgetManager.getInstance(this);
            ComponentName turntable = new ComponentName(this, TurntableWidget.class);
            if (widgets.getAppWidgetIds(turntable).length == 0 && Build.VERSION.SDK_INT >= 26 && widgets.isRequestPinAppWidgetSupported())
                widgets.requestPinAppWidget(turntable, null, null);
            else Toast.makeText(this, R.string.connected, Toast.LENGTH_LONG).show();
        }
        finish();
    }
}
