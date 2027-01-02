package org.vijayibharat.judolibrary;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;

/** The widget's key and its copy of the match list. The key only opens the list, not the videos or the account. */
final class Library {
    private static final int LIMIT = 1_000_000;
    private final Context context;
    private final SharedPreferences store;

    Library(Context context) {
        this.context = context;
        store = context.getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    boolean connected() { return store.contains("key"); }
    void connect(String key) { store.edit().clear().putString("key", key).apply(); }
    List<Bout> bouts() { return Bout.list(store.getString("matches", "")); }

    /** Each widget remembers the match it shows, by id, so new matches don't move it. */
    int shown(int widget, List<Bout> bouts) {
        int id = store.getInt("at" + widget, -1);
        for (int i = 0; i < bouts.size(); i++) if (bouts.get(i).id == id) return i;
        return 0;
    }
    void show(int widget, int id) { store.edit().putInt("at" + widget, id).apply(); }
    void forget(int widget) { store.edit().remove("at" + widget).apply(); }

    /** Fetches the list. When the website no longer accepts the key, the names saved on the phone are deleted too. */
    void refresh() { refresh(context.getString(R.string.site)); }

    void refresh(String site) {
        String key = store.getString("key", null);
        if (key == null) return;
        HttpURLConnection call = null;
        try {
            call = (HttpURLConnection) new URL(site + "api/widget").openConnection();
            call.setConnectTimeout(4000);
            call.setReadTimeout(4000);
            call.setInstanceFollowRedirects(false);
            call.setRequestProperty("Authorization", "Bearer " + key);
            int status = call.getResponseCode();
            if (status == 401) store.edit().clear().apply();
            else if (status == 200) {
                String body = read(call.getInputStream());
                if (body.contains("\"matches\"")) store.edit().putString("matches", body).apply();
            }
        } catch (IOException e) {
            // Offline: the widget keeps showing the last list.
        } finally {
            if (call != null) call.disconnect();
        }
    }

    private static String read(InputStream in) throws IOException {
        try (in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] part = new byte[8192];
            for (int n; (n = in.read(part)) > 0; ) {
                out.write(part, 0, n);
                if (out.size() > LIMIT) throw new IOException("Too long");
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }
}
