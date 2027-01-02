package org.vijayibharat.judolibrary;

import static org.junit.Assert.*;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;

import android.net.Uri;
import android.view.View;
import android.widget.FrameLayout;

import java.io.File;
import java.io.FileOutputStream;
import java.util.List;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

/** Draws the widget as a phone would and taps it. The pictures land in build/widget. Names are made up. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35, qualifiers = "w411dp-h891dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class WidgetTest {
    static final String KEY = "abcdefghijklmnopqrstuvwxyz0123456789", LIST = "{\"matches\":["
        + "{\"id\":7,\"athlete\":\"Asha Example\",\"event\":\"Example Cup 2026\",\"detail\":\"Final, -57 kg\",\"opponent\":\"Meera Sample (ABC)\",\"result\":\"Won 0:55\",\"won\":true,\"weight\":\"-57\",\"medal\":\"gold\"},"
        + "{\"id\":9,\"athlete\":\"Lalngaihawmi Longname Exampleperson\",\"event\":\"A Very Long Competition Name For Juniors 2026\",\"detail\":\"Quarter-final, +100 kg\",\"opponent\":\"Another Extremely Long Opponent Name (XYZ)\",\"result\":\"Lost 8:14\",\"won\":false,\"weight\":\"+100\",\"medal\":\"\"},"
        + "{\"id\":4,\"athlete\":\"आशा उदाहरण\",\"event\":\"उदाहरण कप 2026\",\"detail\":\"सेमी-फ़ाइनल, -44 kg\",\"opponent\":\"Meera Sample (ABC)\",\"result\":\"\",\"won\":false,\"weight\":\"-44\",\"medal\":\"bronze\"}]}";
    Context context;

    @Before public void start() { context = RuntimeEnvironment.getApplication(); }
    void fill() { new Library(context).connect(KEY); context.getSharedPreferences("widget", 0).edit().putString("matches", LIST).commit(); }

    View show(String name, int w, int h) throws Exception {
        View v = TurntableWidget.views(context, 1, w, h).apply(context, new FrameLayout(context));
        float d = context.getResources().getDisplayMetrics().density;
        v.measure(View.MeasureSpec.makeMeasureSpec((int) (w * d), View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec((int) (h * d), View.MeasureSpec.EXACTLY));
        v.layout(0, 0, v.getMeasuredWidth(), v.getMeasuredHeight());
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(b));
        new File("build/widget").mkdirs();
        try (FileOutputStream out = new FileOutputStream("build/widget/" + name + ".png")) { b.compress(Bitmap.CompressFormat.PNG, 100, out); }
        return v;
    }

    @Test public void drawsEveryState() throws Exception {
        show("connect", 360, 190);
        new Library(context).connect(KEY);
        show("empty", 360, 190);
        fill();
        show("won", 360, 190); show("small", 250, 110); show("tall", 360, 300);
        new Library(context).show(1, 9); show("lost-long", 360, 190); show("lost-small", 250, 110);
        new Library(context).show(1, 4); show("hindi", 360, 190);
    }

    @Test public void tapsOpenTheMatchAndKeysChangeIt() throws Exception {
        fill();
        View v = show("taps", 360, 190);
        v.findViewById(R.id.play).performClick();
        Intent open = Shadows.shadowOf(RuntimeEnvironment.getApplication()).getNextStartedActivity();
        assertEquals("https://vbf-judo-library.vercel.app/match/7", open.getDataString());
        Library library = new Library(context);
        List<Bout> bouts = library.bouts();
        TurntableWidget widget = new TurntableWidget();
        int id = Shadows.shadowOf(AppWidgetManager.getInstance(context)).createWidget(TurntableWidget.class, R.layout.turntable);
        Intent turn = new Intent("org.vijayibharat.judolibrary.TURN").putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        widget.onReceive(context, turn.putExtra("by", -1)); assertEquals(2, library.shown(id, bouts));
        widget.onReceive(context, turn.putExtra("by", 1)); assertEquals(0, library.shown(id, bouts));
    }

    @Test public void notConnectedOpensSettings() throws Exception {
        show("taps", 360, 190).findViewById(R.id.record).performClick();
        assertEquals("https://vbf-judo-library.vercel.app/settings?widget=1", Shadows.shadowOf(RuntimeEnvironment.getApplication()).getNextStartedActivity().getDataString());
    }

    @Test public void onlyAWellFormedKeyConnects() {
        Robolectric.buildActivity(ConnectActivity.class, new Intent(Intent.ACTION_VIEW, Uri.parse("vbfjudo://widget?key=<bad>"))).create();
        assertFalse(new Library(context).connected());
        Robolectric.buildActivity(ConnectActivity.class, new Intent(Intent.ACTION_VIEW, Uri.parse("vbfjudo://widget?key=" + KEY))).create();
        assertTrue(new Library(context).connected());
    }

    @Test public void refreshSavesTheListAndForgetsItWhenTheKeyIsRefused() throws Exception {
        int[] status = { 200 };
        String[] sent = { null };
        java.net.ServerSocket server = new java.net.ServerSocket(0, 5, java.net.InetAddress.getByName("127.0.0.1"));
        Thread answers = new Thread(() -> {
            while (true) try (java.net.Socket call = server.accept()) {
                java.io.BufferedReader in = new java.io.BufferedReader(new java.io.InputStreamReader(call.getInputStream()));
                for (String line; (line = in.readLine()) != null && !line.isEmpty(); ) if (line.startsWith("Authorization: ")) sent[0] = line.substring(15);
                byte[] body = LIST.getBytes("UTF-8");
                call.getOutputStream().write(("HTTP/1.1 " + status[0] + " X\r\nContent-Length: " + body.length + "\r\nConnection: close\r\n\r\n").getBytes());
                call.getOutputStream().write(body);
            } catch (java.io.IOException e) { if (server.isClosed()) return; }
        });
        answers.setDaemon(true);
        answers.start();
        String site = "http://127.0.0.1:" + server.getLocalPort() + "/";
        Library library = new Library(context);
        library.connect(KEY);
        library.refresh(site);
        assertEquals("Bearer " + KEY, sent[0]); assertEquals(3, library.bouts().size());
        status[0] = 500; library.refresh(site); assertEquals(3, library.bouts().size());
        status[0] = 401; library.refresh(site); assertTrue(library.bouts().isEmpty()); assertFalse(library.connected());
        server.close();
    }

    @Test public void brokenListShowsNothing() { assertTrue(Bout.list("{\"matches\":[{\"id\":\"x\"}]}").isEmpty()); assertTrue(Bout.list("").isEmpty()); }
}
