package com.leosiqra.app;

import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;

// Plugin "NotifBank": jembatan Pembaca Notifikasi ke halaman web (src/lib/notifBank.ts).
@CapacitorPlugin(name = "NotifBank")
public class NotifBankPlugin extends Plugin {
    private static volatile NotifBankPlugin aktif;

    // Dikenali dari nama paket ATAU nama aplikasi; hanya untuk menaruhnya di atas daftar.
    // Aplikasi lain tetap bisa dipilih pengguna, kecuali yang ada di AplikasiTerlarang.
    private static final Set<String> PAKET_KENAL = new HashSet<>(Arrays.asList(
        "com.bca", "id.bmri.livin", "com.jago.digitalBanking", "com.btpn.dc", "com.bcadigital.blu", "com.bnc.finance",
        "com.alloapp.yump", "id.co.bankraya.apps", "id.dana", "com.shopeepay.id", "com.shopee.id"));
    private static final Pattern NAMA_DOMPET = Pattern.compile(
        "\\b(?:gopay|gojek|ovo|dana|shopee|shopeepay|linkaja|doku|astrapay|i\\.?saku|flip|paypal|tokopedia)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern NAMA_BANK = Pattern.compile(
        "bank|\\b(?:my)?bca\\b|livin|mandiri|\\bbri(?:mo)?\\b|\\bbni\\b|wondr|\\bbsi\\b|byond|\\bbtn\\b|\\bbale\\b|\\bocto\\b|cimb|permata|danamon|\\bjago\\b|jenius|\\bblu\\b|ocbc|maybank|m2u|\\buob\\b|tmrw|\\bkrom\\b|\\bbjb\\b|\\bmega\\b|panin|\\bdbs\\b|\\bhsbc\\b|sinarmas|simobi",
        Pattern.CASE_INSENSITIVE);

    static boolean dompet(String paket, String nama) {
        return NAMA_DOMPET.matcher(nama).find() || paket.startsWith("com.shopee") || paket.equals("id.dana") || paket.equals("ovo.id");
    }

    static String namaAplikasi(Context c, String paket) {
        PackageManager pm = c.getPackageManager();
        try {
            ApplicationInfo info = pm.getApplicationInfo(paket, 0);
            String n = pm.getApplicationLabel(info).toString().trim();
            return n.length() > 40 ? n.substring(0, 40) : n;
        } catch (PackageManager.NameNotFoundException e) {
            return paket;
        }
    }

    static void adaBaru() {
        NotifBankPlugin p = aktif;
        if (p != null) p.notifyListeners("baru", new JSObject());
    }

    private ComponentName service() {
        return new ComponentName(getContext(), NotifBankListener.class);
    }

    private boolean tersedia() {
        try {
            getContext().getPackageManager().getServiceInfo(service(), 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private boolean diizinkan() {
        return NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName());
    }

    @Override
    public void load() {
        aktif = this;
        periksaIntent(getActivity().getIntent());
        lepasYangDiblokir();
        // Beberapa HP memutus listener setelah aplikasi diperbarui; minta sambung lagi.
        if (Build.VERSION.SDK_INT >= 24 && tersedia() && diizinkan()) NotificationListenerService.requestRebind(service());
    }

    // Pilihan dari versi lama bisa memuat aplikasi SMS atau chat.
    private void lepasYangDiblokir() {
        Context c = getContext();
        Set<String> semua = NotifBankSimpanan.paket(c);
        Set<String> boleh = new HashSet<>();
        for (String p : semua) if (!AplikasiTerlarang.diblokir(c, p)) boleh.add(p);
        if (boleh.size() < semua.size()) NotifBankSimpanan.atur(c, NotifBankSimpanan.pemilik(c), boleh);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        periksaIntent(intent);
    }

    @Override
    protected void handleOnDestroy() {
        if (aktif == this) aktif = null;
    }

    private void periksaIntent(Intent intent) {
        if (intent == null || !NotifBankListener.AKSI_BUKA.equals(intent.getAction())) return;
        intent.setAction(Intent.ACTION_MAIN); // sekali saja, tidak terulang saat layar dibuat ulang
        notifyListeners("buka", new JSObject(), true); // disimpan sampai halaman web siap
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        JSObject o = new JSObject();
        o.put("tersedia", tersedia());
        o.put("diizinkan", diizinkan());
        o.put("bolehMemberiTahu", NotificationManagerCompat.from(c).areNotificationsEnabled());
        o.put("pemilik", NotifBankSimpanan.pemilik(c));
        o.put("paket", new JSArray(NotifBankSimpanan.paket(c)));
        call.resolve(o);
    }

    // Aplikasi yang terpasang dan punya ikon. Daftarnya hanya tampil di HP, tidak dikirim.
    @PluginMethod
    public void daftarAplikasi(PluginCall call) {
        Context c = getContext();
        PackageManager pm = c.getPackageManager();
        Intent q = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        Set<String> sudah = new HashSet<>();
        JSArray hasil = new JSArray();
        for (ResolveInfo r : pm.queryIntentActivities(q, 0)) {
            String paket = r.activityInfo.packageName;
            if (paket.equals(c.getPackageName()) || !sudah.add(paket) || AplikasiTerlarang.diblokir(c, paket)) continue;
            String nama = namaAplikasi(c, paket);
            boolean kenal = PAKET_KENAL.contains(paket) || NAMA_BANK.matcher(nama).find() || dompet(paket, nama);
            JSObject o = new JSObject();
            o.put("paket", paket);
            o.put("nama", nama);
            o.put("keuangan", kenal);
            o.put("terakhir", NotifBankSimpanan.terakhir(c, paket));
            hasil.put(o);
        }
        JSObject o = new JSObject();
        o.put("aplikasi", hasil);
        call.resolve(o);
    }

    @PluginMethod
    public void bukaIzin(PluginCall call) {
        try {
            Intent i;
            if (Build.VERSION.SDK_INT >= 30) {
                i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                    .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, service().flattenToString());
                if (i.resolveActivity(getContext().getPackageManager()) == null) i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            } else {
                i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            }
            getActivity().startActivity(i);
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Pengaturan akses notifikasi tidak bisa dibuka.");
        }
    }

    // Info aplikasi: tempat "Izinkan setelan yang dibatasi" (Android 13+, APK di luar Play Store).
    @PluginMethod
    public void bukaInfoAplikasi(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Info aplikasi tidak bisa dibuka.");
        }
    }

    @PluginMethod
    public void atur(PluginCall call) {
        String pemilik = call.getString("pemilik", "");
        JSArray daftar = call.getArray("paket");
        if (pemilik == null || pemilik.isEmpty() || daftar == null) {
            call.reject("pemilik dan paket wajib diisi");
            return;
        }
        Set<String> paket = new HashSet<>();
        for (int i = 0; i < daftar.length(); i++) {
            String s = daftar.optString(i, "");
            if (s.matches("[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*") && !AplikasiTerlarang.diblokir(getContext(), s)) paket.add(s);
        }
        NotifBankSimpanan.atur(getContext(), pemilik, paket);
        call.resolve();
    }

    @PluginMethod
    public void matikan(PluginCall call) {
        NotifBankSimpanan.hapusSemua(getContext());
        bersihkanNotif();
        call.resolve();
    }

    @PluginMethod
    public void antrean(PluginCall call) {
        JSObject o = new JSObject();
        o.put("pemilik", NotifBankSimpanan.pemilik(getContext()));
        o.put("isi", NotifBankSimpanan.antrean(getContext()));
        call.resolve(o);
    }

    @PluginMethod
    public void buang(PluginCall call) {
        JSArray daftar = call.getArray("id");
        Set<String> id = new HashSet<>();
        for (int i = 0; daftar != null && i < daftar.length(); i++) id.add(daftar.optString(i, ""));
        NotifBankSimpanan.buang(getContext(), id);
        call.resolve();
    }

    // Kotak Masuk sudah dibuka → pemberitahuannya tidak perlu lagi.
    @PluginMethod
    public void bersihkanNotif(PluginCall call) {
        bersihkanNotif();
        call.resolve();
    }

    private void bersihkanNotif() {
        NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        for (StatusBarNotification s : nm.getActiveNotifications()) {
            if (NotifBankListener.TAG_NOTIF.equals(s.getTag())) nm.cancel(s.getTag(), s.getId());
        }
    }
}
