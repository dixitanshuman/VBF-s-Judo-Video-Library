package org.vijayibharat.judolibrary;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;

/** One match as the website sends it. Every text arrives ready to show, in the person's own language. */
final class Bout {
    final int id;
    final String athlete, event, detail, opponent, result, weight, medal;
    final boolean won;

    Bout(JSONObject o) throws JSONException {
        id = o.getInt("id");
        athlete = o.getString("athlete");
        event = o.optString("event");
        detail = o.optString("detail");
        opponent = o.optString("opponent");
        result = o.optString("result");
        weight = o.optString("weight");
        medal = o.optString("medal");
        won = o.optBoolean("won");
    }

    static List<Bout> list(String json) {
        List<Bout> bouts = new ArrayList<>();
        try {
            JSONArray all = new JSONObject(json).getJSONArray("matches");
            for (int i = 0; i < all.length(); i++) bouts.add(new Bout(all.getJSONObject(i)));
        } catch (JSONException e) {
            bouts.clear();
        }
        return bouts;
    }
}
