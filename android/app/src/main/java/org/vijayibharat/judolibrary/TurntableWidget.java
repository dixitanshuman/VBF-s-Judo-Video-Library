package org.vijayibharat.judolibrary;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import java.util.List;

public class TurntableWidget extends AppWidgetProvider {
    private static final String TURN = "org.vijayibharat.judolibrary.TURN", REFRESH = "org.vijayibharat.judolibrary.REFRESH";

    static void refreshAll(Context context) {
        context.sendBroadcast(new Intent(context, TurntableWidget.class).setAction(REFRESH));
    }

    @Override public void onReceive(Context context, Intent intent) {
        if (TURN.equals(intent.getAction())) {
            int widget = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0);
            Library library = new Library(context);
            List<Bout> bouts = library.bouts();
            if (!bouts.isEmpty()) {
                int to = Math.floorMod(library.shown(widget, bouts) + intent.getIntExtra("by", 1), bouts.size());
                library.show(widget, bouts.get(to).id);
            }
            draw(context, widget);
        } else if (REFRESH.equals(intent.getAction())) refresh(context);
        else super.onReceive(context, intent);
    }

    @Override public void onUpdate(Context context, AppWidgetManager widgets, int[] ids) {
        for (int id : ids) draw(context, id);
        refresh(context);
    }

    @Override public void onAppWidgetOptionsChanged(Context context, AppWidgetManager widgets, int id, Bundle size) { draw(context, id); }

    @Override public void onDeleted(Context context, int[] ids) {
        Library library = new Library(context);
        for (int id : ids) library.forget(id);
    }

    private void refresh(Context context) {
        PendingResult waiting = goAsync();
        new Thread(() -> {
            try {
                new Library(context).refresh();
                for (int id : AppWidgetManager.getInstance(context).getAppWidgetIds(new ComponentName(context, TurntableWidget.class))) draw(context, id);
            } finally {
                if (waiting != null) waiting.finish();
            }
        }).start();
    }

    private static void draw(Context context, int widget) {
        AppWidgetManager widgets = AppWidgetManager.getInstance(context);
        Bundle size = widgets.getAppWidgetOptions(widget);
        boolean wide = context.getResources().getConfiguration().orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE;
        int w = size.getInt(wide ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        int h = size.getInt(wide ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        widgets.updateAppWidget(widget, views(context, widget, w > 0 ? w : 340, h > 0 ? h : 180));
    }

    static RemoteViews views(Context context, int widget, int widthDp, int heightDp) {
        Library library = new Library(context);
        List<Bout> bouts = library.bouts();
        Bout bout = bouts.isEmpty() ? null : bouts.get(library.shown(widget, bouts));
        String title = context.getString(library.connected() ? R.string.empty_title : R.string.connect_title);
        String text = context.getString(library.connected() ? R.string.empty_text : R.string.connect_text);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.turntable);
        views.setImageViewBitmap(R.id.picture, new Turntable(context).draw(widthDp, heightDp, bout, title, text));
        String said = bout == null ? title + ". " + text : bout.athlete + ", " + bout.detail + ", " + bout.opponent + ", " + bout.result + ", " + bout.event;
        views.setContentDescription(R.id.record, said);
        views.setViewVisibility(R.id.keys, bout == null ? View.INVISIBLE : View.VISIBLE);

        String site = context.getString(R.string.site);
        PendingIntent open = open(context, widget, site + (bout != null ? "match/" + bout.id : library.connected() ? "" : "settings?widget=1"));
        for (int part : new int[] { R.id.record, R.id.words, R.id.play }) views.setOnClickPendingIntent(part, open);
        views.setOnClickPendingIntent(R.id.previous, turn(context, widget, -1));
        views.setOnClickPendingIntent(R.id.next, turn(context, widget, 1));
        return views;
    }

    private static PendingIntent open(Context context, int widget, String address) {
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse(address), context, LauncherActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(context, widget, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent turn(Context context, int widget, int by) {
        Intent turn = new Intent(context, TurntableWidget.class).setAction(TURN).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widget).putExtra("by", by);
        return PendingIntent.getBroadcast(context, widget * 2 + (by > 0 ? 1 : 0), turn, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
