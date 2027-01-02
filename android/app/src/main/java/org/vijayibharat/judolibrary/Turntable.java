package org.vijayibharat.judolibrary;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.SweepGradient;
import android.graphics.Typeface;
import android.os.Build;
import android.text.TextPaint;
import android.text.TextUtils;

/** Draws the record player at the widget's exact size, in the colours of the website's turntable. */
final class Turntable {
    /** The share of the width that the record gets, and of the height that the keys get. layout/turntable.xml repeats both. */
    private static final float LEFT = .5f, KEYS = .34f;
    private static final int GOLD = 0xffffd257, SILVER = 0xffdfe6f0, BRONZE = 0xfff0a578, BLUE = 0xff8ab4ff, INK = 0xff10131c;

    private final Context context;
    private final Typeface heavy, plain;
    private Canvas canvas;

    Turntable(Context context) {
        this.context = context;
        heavy = font(R.font.saira_heavy, Typeface.defaultFromStyle(Typeface.BOLD_ITALIC));
        plain = font(R.font.saira, Typeface.DEFAULT);
    }

    private Typeface font(int id, Typeface other) {
        try { return Build.VERSION.SDK_INT >= 26 ? context.getResources().getFont(id) : other; }
        catch (RuntimeException e) { return other; }
    }

    Bitmap draw(int widthDp, int heightDp, Bout bout, String title, String text) {
        // A widget's picture may not use more memory than one and a half screens, so very large ones are drawn a little smaller.
        float scale = Math.min(context.getResources().getDisplayMetrics().density, (float) Math.sqrt(1_200_000f / (widthDp * heightDp)));
        Bitmap picture = Bitmap.createBitmap(Math.round(widthDp * scale), Math.round(heightDp * scale), Bitmap.Config.ARGB_8888);
        canvas = new Canvas(picture);
        canvas.scale(scale, scale);
        float w = widthDp, h = heightDp;

        Paint deck = new Paint(Paint.ANTI_ALIAS_FLAG);
        deck.setShader(new LinearGradient(0, 0, w, h, new int[] { 0xff1d4fc0, 0xff0a1f5c, 0xff3b1a3a }, new float[] { 0, .55f, 1 }, Shader.TileMode.CLAMP));
        canvas.drawRoundRect(new RectF(0, 0, w, h), 26, 26, deck);

        float r = Math.min(h / 2 - 14, w * LEFT / 2 - 16), cx = Math.max(r + 14, w * LEFT / 2 - 10), cy = h / 2;
        int label = bout == null ? BLUE : switch (bout.medal) { case "gold" -> GOLD; case "silver" -> SILVER; case "bronze" -> BRONZE; default -> BLUE; };
        record(cx, cy, r, label, bout == null ? "" : bout.weight);
        arm(cx, cy, r);

        float x = w * LEFT + 8, room = w - x - 14;
        if (bout == null) { words(x, h / 2 - h * .02f, room, h, title, text); return picture; }

        // The text block fills the space above the keys.
        float top = 12, space = h * (1 - KEYS) - top, unit = Math.min(space / 100, 1.35f);
        float y = top + (space - 100 * unit) / 2;
        line(bout.event, x, y + 11 * unit, room, 12 * unit, plain, 0xffc9d6f7);
        line(bout.athlete, x, y + 36 * unit, room, 26 * unit, heavy, Color.WHITE);
        line(bout.detail, x, y + 53 * unit, room, 13.5f * unit, plain, Color.WHITE);
        line(bout.opponent, x, y + 69 * unit, room, 13.5f * unit, plain, Color.WHITE);
        if (!bout.result.isEmpty()) result(bout, x, y + 77 * unit, room, unit);
        keys(w * LEFT, w * (1 - LEFT), h * (1 - KEYS), h * KEYS - 6, label);
        return picture;
    }

    private void record(float cx, float cy, float r, int label, String weight) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(0x55000000); canvas.drawCircle(cx, cy + 4, r + 2, p);
        p.setColor(0xff0b0c10); canvas.drawCircle(cx, cy, r, p);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1); p.setColor(0xff262932);
        for (float g = r * .42f; g < r - 1; g += 2.6f) canvas.drawCircle(cx, cy, g, p);
        p.setStyle(Paint.Style.FILL); p.setColor(Color.WHITE);
        p.setShader(new SweepGradient(cx, cy, new int[] { 0, 0x4dffffff, 0, 0, 0x3dffffff, 0, 0 }, new float[] { .03f, .09f, .15f, .53f, .59f, .65f, 1 }));
        canvas.drawCircle(cx, cy, r, p);
        p.setShader(null);
        float l = r * .39f;
        p.setColor(label); canvas.drawCircle(cx, cy, l, p);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.5f); p.setColor(0x4d000000); canvas.drawCircle(cx, cy, l * .88f, p);
        p.setStyle(Paint.Style.FILL); p.setColor(0xff0b0c10); canvas.drawCircle(cx, cy, r * .05f, p);
        TextPaint t = paint(l * .5f, heavy, INK);
        t.setTextAlign(Paint.Align.CENTER);
        canvas.drawText(weight, cx, cy - l * .22f, t);
    }

    private void arm(float cx, float cy, float r) {
        float u = r / 80, ax = cx + 88 * u, ay = cy - 66 * u;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(0xff2a3350); canvas.drawCircle(ax, ay, 15 * u, p);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1); p.setColor(0xff8fa3cf); canvas.drawCircle(ax, ay, 15 * u, p);
        p.setColor(0xffdfe7fb); p.setStrokeWidth(5 * u); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
        Path tube = new Path();
        tube.moveTo(ax, ay); tube.lineTo(ax - 4 * u, ay + 84 * u); tube.lineTo(ax - 32 * u, ay + 114 * u);
        canvas.drawPath(tube, p);
        p.setStyle(Paint.Style.FILL); canvas.drawCircle(ax, ay, 6 * u, p);
        canvas.save();
        canvas.rotate(43, ax - 32 * u, ay + 114 * u);
        p.setColor(0xffff7a4d); canvas.drawRoundRect(new RectF(ax - 38 * u, ay + 110 * u, ax - 26 * u, ay + 130 * u), 2 * u, 2 * u, p);
        canvas.restore();
    }

    private void result(Bout b, float x, float y, float room, float unit) {
        TextPaint t = paint(15 * unit, heavy, b.won ? 0xff00301d : 0xff2b0400);
        String s = TextUtils.ellipsize((b.won ? "\u2713 " : "\u2715 ") + b.result, t, room - 16 * unit, TextUtils.TruncateAt.END).toString();
        Paint back = new Paint(Paint.ANTI_ALIAS_FLAG);
        back.setColor(b.won ? 0xff2fe39a : 0xffff5b4a);
        canvas.drawRoundRect(new RectF(x, y, x + t.measureText(s) + 16 * unit, y + 22 * unit), 4, 4, back);
        canvas.drawText(s, x + 8 * unit, y + 16.5f * unit, t);
    }

    private void keys(float left, float width, float top, float height, int label) {
        float step = width / 3, cy = top + height / 2, big = Math.min(23, height / 2 - 1), small = Math.min(19, big * .86f);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        for (int i = 0; i < 3; i++) {
            float cx = left + step * (i + .5f), r = i == 1 ? big : small, a = r * .4f;
            p.setColor(i == 1 ? label : 0x26ffffff); canvas.drawCircle(cx, cy, r, p);
            p.setColor(i == 1 ? INK : Color.WHITE);
            int d = i == 0 ? -1 : 1;
            Path arrow = new Path();
            arrow.moveTo(cx + a * d, cy); arrow.lineTo(cx - a * .75f * d, cy - a); arrow.lineTo(cx - a * .75f * d, cy + a); arrow.close();
            canvas.drawPath(arrow, p);
            if (i != 1) canvas.drawRect(Math.min(cx + a * d, cx + a * 1.25f * d), cy - a, Math.max(cx + a * d, cx + a * 1.25f * d), cy + a, p);
        }
    }

    private void words(float x, float y, float room, float h, String title, String text) {
        line(title, x, y, room, Math.min(28, h * .2f), heavy, Color.WHITE);
        TextPaint t = paint(14, plain, 0xffc9d6f7);
        android.text.StaticLayout block = android.text.StaticLayout.Builder.obtain(text, 0, text.length(), t, (int) room).setMaxLines(3).build();
        canvas.save(); canvas.translate(x, y + 8); block.draw(canvas); canvas.restore();
    }

    private void line(String s, float x, float y, float room, float size, Typeface font, int colour) {
        TextPaint t = paint(size, font, colour);
        // A long name first gets smaller, down to two thirds, and is then cut.
        float wide = t.measureText(s);
        if (wide > room) t.setTextSize(size * Math.max(.66f, room / wide * .98f));
        canvas.drawText(TextUtils.ellipsize(s, t, room, TextUtils.TruncateAt.END).toString(), x, y, t);
    }

    private static TextPaint paint(float size, Typeface font, int colour) {
        TextPaint t = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        t.setTextSize(size); t.setTypeface(font); t.setColor(colour);
        return t;
    }
}
