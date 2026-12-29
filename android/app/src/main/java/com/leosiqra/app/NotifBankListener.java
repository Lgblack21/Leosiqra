package com.leosiqra.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONException;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.UUID;

// Pembaca notifikasi bank/e-wallet. Android memberi izin "Akses notifikasi" untuk SEMUA
// aplikasi, jadi saringannya di sini: aplikasi SMS, chat, email, dan pembuat kode diblokir, nama paket diperiksa lebih dulu, dan isi notifikasi
// dari aplikasi yang tidak dipilih pengguna tidak pernah dibuka. Transaksi yang terbaca
// masuk antrean di HP, lalu Leosiqra memberi notifikasi sendiri; pengguna yang
// menyimpan atau menolaknya di Kotak Masuk.
public class NotifBankListener extends NotificationListenerService {
    static final String AKSI_BUKA = "com.leosiqra.app.BUKA_TRANSAKSI_BANK";
    static final String TAG_NOTIF = "transaksi_bank";
    private static final String SALURAN = "transaksi_bank";

    static volatile NotifBankListener tersambung;

    private void tolakDiAndroid() {
        if (Build.VERSION.SDK_INT < 31) return;
        new Thread(() -> {
            try {
                migrateNotificationFilter(FLAG_FILTER_TYPE_ALERTING | FLAG_FILTER_TYPE_SILENT, AplikasiTerlarang.terpasang(getApplicationContext()));
            } catch (RuntimeException e) {
                Log.w("NotifBank", "Gagal memasang saringan Android", e);
            }
        }).start();
    }

    @Override
    public void onListenerDisconnected() {
        tersambung = null;
    }

    @Override
    public void onListenerConnected() {
        tersambung = this;
        tolakDiAndroid();
        // Yang datang saat service sempat dimatikan HP dan masih tampil di layar.
        try {
            StatusBarNotification[] aktif = getActiveNotifications();
            if (aktif != null) for (StatusBarNotification s : aktif) proses(s);
        } catch (RuntimeException e) {
            Log.w("NotifBank", "Gagal membaca notifikasi yang masih tampil", e);
        }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            proses(sbn);
        } catch (RuntimeException e) {
            // Jangan pernah mencetak isi notifikasinya.
            Log.w("NotifBank", "Gagal membaca notifikasi", e);
        }
    }

    private void proses(StatusBarNotification sbn) {
        if (sbn == null) return;
        Context c = getApplicationContext();
        String paket = sbn.getPackageName();
        if (paket.equals(c.getPackageName()) || !NotifBankSimpanan.paket(c).contains(paket)) return;
        if (AplikasiTerlarang.diblokir(c, paket)) return;
        if (sbn.getPostTime() < NotifBankSimpanan.sejak(c)) return;
        Notification n = sbn.getNotification();
        if (n == null || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0 || sbn.isOngoing()) return;
        NotifBankSimpanan.tandaiTerbaca(c, paket, sbn.getPostTime());

        Bundle x = n.extras;
        if (percakapan(x)) return;
        String judul = teks(x, Notification.EXTRA_TITLE);
        String isi = teks(x, Notification.EXTRA_BIG_TEXT);
        if (isi.isEmpty()) isi = teks(x, Notification.EXTRA_TEXT);
        String nama = NotifBankPlugin.namaAplikasi(c, paket);
        PembacaTransaksi.Hasil h = PembacaTransaksi.baca(judul, isi, NotifBankPlugin.dompet(paket, nama));
        if (h == null) return;

        try {
            JSONObject o = new JSONObject()
                .put("id", UUID.randomUUID().toString())
                .put("aplikasi", nama)
                .put("jenis", h.masuk ? "pemasukan" : "pengeluaran")
                .put("nominal", h.nominal)
                .put("catatan", h.catatan)
                .put("mungkinTransfer", h.mungkinTransfer)
                .put("waktu", sbn.getPostTime());
            if (!NotifBankSimpanan.tambah(c, o, sidik(paket + "\n" + judul + "\n" + isi), sbn.getPostTime())) return;
            beriTahu(c, o.getString("id"), nama, h);
            NotifBankPlugin.adaBaru();
        } catch (JSONException e) {
            Log.w("NotifBank", "Gagal menyimpan transaksi", e);
        }
    }

    static boolean percakapan(Bundle x) {
        return x != null && (Notification.MessagingStyle.class.getName().equals(x.getString(Notification.EXTRA_TEMPLATE))
            || x.containsKey(Notification.EXTRA_MESSAGES));
    }

    private static String teks(Bundle x, String kunci) {
        CharSequence s = x == null ? null : x.getCharSequence(kunci);
        return s == null ? "" : s.toString();
    }

    private static String sidik(String s) {
        try {
            byte[] b = MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 12; i++) sb.append(String.format("%02x", b[i] & 0xFF));
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            return Integer.toHexString(s.hashCode());
        }
    }

    private static void beriTahu(Context c, String id, String aplikasi, PembacaTransaksi.Hasil h) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(SALURAN, "Transaksi bank & e-wallet", NotificationManager.IMPORTANCE_HIGH));
        }
        NumberFormat f = NumberFormat.getIntegerInstance(new Locale("id", "ID"));
        String judul = (h.masuk ? "Uang masuk" : "Uang keluar") + " Rp" + f.format(h.nominal);
        String isi = aplikasi + (h.catatan.isEmpty() ? "" : " · " + h.catatan) + ". Ketuk untuk simpan atau tolak.";
        Intent buka = new Intent(c, MainActivity.class).setAction(AKSI_BUKA)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, buka, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder dasar = new NotificationCompat.Builder(c, SALURAN)
            .setSmallIcon(R.drawable.ic_stat_leosiqra)
            .setColor(ContextCompat.getColor(c, R.color.notification_accent));
        // Di layar kunci nominalnya tidak ditampilkan (kalau HP menyembunyikan isi sensitif).
        Notification umum = dasar.setContentTitle("Ada transaksi baru").setContentText("Buka Leosiqra untuk simpan atau tolak.").build();
        Notification n = new NotificationCompat.Builder(c, SALURAN)
            .setSmallIcon(R.drawable.ic_stat_leosiqra)
            .setColor(ContextCompat.getColor(c, R.color.notification_accent))
            .setContentTitle(judul)
            .setContentText(isi)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(isi))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPublicVersion(umum)
            .setContentIntent(pi)
            .setAutoCancel(true)
            .build();
        nm.notify(TAG_NOTIF, id.hashCode(), n); // tanpa izin notifikasi: diabaikan Android, antrean tetap ada
    }
}
