package com.leosiqra.app;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

// Pengaturan & antrean Pembaca Notifikasi, hanya di HP ini (SharedPreferences privat,
// tidak ikut cadangan Google). Antrean = transaksi yang belum sempat dipindah ke Kotak
// Masuk. Listener dan plugin berjalan di proses yang sama, jadi cukup satu kunci.
final class NotifBankSimpanan {
    private static final String FILE = "notif_bank";
    private static final int MAKS_ANTREAN = 100;
    private static final int MAKS_JEJAK = 200;
    private static final long JEDA_SAMA_MS = 10 * 60 * 1000L;

    private NotifBankSimpanan() { }

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }

    static String pemilik(Context c) {
        return sp(c).getString("pemilik", "");
    }

    static Set<String> paket(Context c) {
        return new HashSet<>(sp(c).getStringSet("paket", Collections.emptySet()));
    }

    static long sejak(Context c) {
        return sp(c).getLong("sejak", Long.MAX_VALUE);
    }

    // Ganti pemilik akun → antrean akun lama dibuang, tidak boleh pindah ke akun lain.
    static synchronized void atur(Context c, String pemilik, Set<String> paket) {
        SharedPreferences.Editor e = sp(c).edit();
        if (!pemilik.equals(pemilik(c))) e.clear();
        if (!pemilik.equals(pemilik(c)) || sejak(c) == Long.MAX_VALUE) e.putLong("sejak", System.currentTimeMillis());
        e.putString("pemilik", pemilik).putStringSet("paket", new HashSet<>(paket)).apply();
    }

    static synchronized void hapusSemua(Context c) {
        sp(c).edit().clear().apply();
    }

    static void tandaiTerbaca(Context c, String paket, long waktu) {
        sp(c).edit().putLong("terakhir:" + paket, waktu).apply();
    }

    static long terakhir(Context c, String paket) {
        return sp(c).getLong("terakhir:" + paket, 0);
    }

    static JSONArray antrean(Context c) {
        return array(c, "antrean");
    }

    private static JSONArray array(Context c, String kunci) {
        try {
            return new JSONArray(sp(c).getString(kunci, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    // false = notifikasi yang sama sudah dicatat (bank sering memperbarui notifikasinya,
    // dan notifikasi yang masih tampil dibaca ulang saat listener tersambung lagi).
    static synchronized boolean tambah(Context c, JSONObject item, String sidik, long waktu) throws JSONException {
        JSONArray jejak = array(c, "jejak");
        JSONArray jejakBaru = new JSONArray();
        for (int i = Math.max(0, jejak.length() - MAKS_JEJAK + 1); i < jejak.length(); i++) {
            JSONObject j = jejak.getJSONObject(i);
            if (sidik.equals(j.getString("s")) && Math.abs(waktu - j.getLong("w")) < JEDA_SAMA_MS) return false;
            jejakBaru.put(j);
        }
        jejakBaru.put(new JSONObject().put("s", sidik).put("w", waktu));

        JSONArray lama = antrean(c);
        JSONArray baru = new JSONArray();
        for (int i = Math.max(0, lama.length() - MAKS_ANTREAN + 1); i < lama.length(); i++) baru.put(lama.get(i));
        baru.put(item);
        sp(c).edit().putString("antrean", baru.toString()).putString("jejak", jejakBaru.toString()).apply();
        return true;
    }

    static synchronized void buang(Context c, Set<String> id) {
        JSONArray lama = antrean(c);
        JSONArray baru = new JSONArray();
        for (int i = 0; i < lama.length(); i++) {
            JSONObject o = lama.optJSONObject(i);
            if (o != null && !id.contains(o.optString("id"))) baru.put(o);
        }
        sp(c).edit().putString("antrean", baru.toString()).apply();
    }
}
