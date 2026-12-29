package com.leosiqra.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeTrue;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.provider.Settings;
import android.provider.Telephony;
import android.service.notification.StatusBarNotification;
import android.util.Log;
import android.view.accessibility.AccessibilityNodeInfo;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry;
import androidx.test.runner.lifecycle.Stage;

import org.json.JSONArray;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicReference;

// Alur asli di Android: izin akses notifikasi menyala, aplikasi lain (shell, berperan sebagai
// bank) memasang notifikasi, lalu antrean dan notifikasi Leosiqra diperiksa.
@RunWith(AndroidJUnit4.class)
public class NotifBankListenerTest {
    private static final String BANK = "com.android.shell";
    private final Instrumentation ins = InstrumentationRegistry.getInstrumentation();
    private final Context c = ins.getTargetContext();

    private String sh(String perintah) throws Exception {
        try (ParcelFileDescriptor fd = ins.getUiAutomation().executeShellCommand(perintah);
             InputStream in = new ParcelFileDescriptor.AutoCloseInputStream(fd)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[1024];
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
            return out.toString("UTF-8");
        }
    }

    // executeShellCommand tidak mengenal tanda kutip, jadi teksnya tanpa spasi (pakai spasi tak putus).
    private void kirim(String tag, String judul, String isi) throws Exception {
        sh("cmd notification post -t " + judul.replace(' ', '\u00A0') + " " + tag + " " + isi.replace(' ', '\u00A0'));
    }

    private JSONArray tunggu(int jumlah) throws Exception {
        for (int i = 0; i < 40 && NotifBankSimpanan.antrean(c).length() < jumlah; i++) Thread.sleep(250);
        return NotifBankSimpanan.antrean(c);
    }

    private int notifKami() {
        int n = 0;
        for (StatusBarNotification s : c.getSystemService(NotificationManager.class).getActiveNotifications())
            if (NotifBankListener.TAG_NOTIF.equals(s.getTag())) n++;
        return n;
    }

    @Before
    public void siap() throws Exception {
        NotifBankSimpanan.hapusSemua(c);
        c.getSystemService(NotificationManager.class).cancelAll();
        sh("pm grant " + c.getPackageName() + " android.permission.POST_NOTIFICATIONS");
        sh("cmd notification allow_listener " + c.getPackageName() + "/" + NotifBankListener.class.getName());
        Thread.sleep(3000);
    }

    @After
    public void beres() {
        NotifBankSimpanan.hapusSemua(c);
    }

    @Test
    public void hanyaAplikasiTerpilihDanBukanOtp() throws Exception {
        // Belum dipilih → tidak dibaca.
        kirim("a", "Transfer Berhasil", "Transfer Rp10.000 ke ANI berhasil");
        Thread.sleep(2000);
        assertEquals(0, NotifBankSimpanan.antrean(c).length());
        assertEquals(0, NotifBankSimpanan.terakhir(c, BANK));

        NotifBankSimpanan.atur(c, "u1", Collections.singleton(BANK));
        Thread.sleep(500);
        kirim("b", "Kode OTP", "Kode OTP 123456 untuk transaksi Rp99.000");
        kirim("c", "Transfer Berhasil", "Transfer Rp50.000 ke BUDI berhasil");
        JSONArray a = tunggu(1);
        assertEquals(1, a.length());
        assertEquals("pengeluaran", a.getJSONObject(0).getString("jenis"));
        assertEquals(50000, a.getJSONObject(0).getDouble("nominal"), 0.001);
        assertEquals("BUDI", a.getJSONObject(0).getString("catatan"));
        assertFalse(a.toString().contains("123456"));
        for (int i = 0; i < 20 && notifKami() == 0; i++) Thread.sleep(250);
        assertEquals(1, notifKami());

        // Bank memasang ulang notifikasi yang sama → tidak dobel.
        kirim("c", "Transfer Berhasil", "Transfer Rp50.000 ke BUDI berhasil");
        Thread.sleep(2000);
        assertEquals(1, NotifBankSimpanan.antrean(c).length());

        // Pindah akun → antrean akun lama dibuang.
        NotifBankSimpanan.atur(c, "u2", Collections.singleton(BANK));
        assertEquals(0, NotifBankSimpanan.antrean(c).length());
    }

    @Test
    public void aplikasiSmsDiblokir() throws Exception {
        String sms = Telephony.Sms.getDefaultSmsPackage(c);
        assertNotNull("Emulator tanpa aplikasi SMS", sms);
        assertTrue(sms, AplikasiTerlarang.diblokir(c, sms));
        assertFalse(AplikasiTerlarang.diblokir(c, BANK));
        for (ResolveInfo r : c.getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:0")), 0))
            assertTrue(r.activityInfo.packageName, AplikasiTerlarang.diblokir(c, r.activityInfo.packageName));
    }

    @Test
    public void percakapanDilewati() throws Exception {
        NotifBankSimpanan.atur(c, "u1", Collections.singleton(BANK));
        Thread.sleep(500);
        sh("cmd notification post -S messaging --conversation Transfer --message Bank:Transfer\u00A0Rp77.000\u00A0ke\u00A0ANI\u00A0berhasil -t Transfer d Transfer\u00A0Rp77.000\u00A0ke\u00A0ANI\u00A0berhasil");
        kirim("e", "Transfer Berhasil", "Transfer Rp50.000 ke BUDI berhasil");
        JSONArray a = tunggu(1);
        Thread.sleep(1500);
        a = NotifBankSimpanan.antrean(c);
        assertEquals(a.toString(), 1, a.length());
        assertEquals(50000, a.getJSONObject(0).getDouble("nominal"), 0.001);
    }

    @Test
    public void androidMenahanPercakapanDanBerlangsung() throws Exception {
        assumeTrue(Build.VERSION.SDK_INT >= 31);
        c.startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
            .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, new ComponentName(c, NotifBankListener.class).flattenToString())
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
        AccessibilityNodeInfo percakapan = null;
        for (int i = 0; i < 40 && percakapan == null; i++) {
            Thread.sleep(500);
            percakapan = centang("Conversations");
        }
        StringBuilder isi = new StringBuilder();
        tulis(ins.getUiAutomation().getRootInActiveWindow(), isi);
        Log.i("UjiSaringan", isi.toString());
        assertNotNull(isi.toString(), percakapan);
        assertFalse(isi.toString(), percakapan.isChecked());
        assertFalse(isi.toString(), percakapan.isEnabled());
        assertFalse(isi.toString(), centang("Real-time").isChecked());
        assertTrue(isi.toString(), centang("Notifications").isChecked());
        assertTrue(isi.toString(), centang("Silent").isChecked());
    }

    @Test
    public void androidMenahanSms() throws Exception {
        assumeTrue(Build.VERSION.SDK_INT >= 31);
        String sms = Telephony.Sms.getDefaultSmsPackage(c);
        assertTrue(AplikasiTerlarang.terpasang(c).contains(sms));
        sh("pm grant " + sms + " android.permission.POST_NOTIFICATIONS");
        boolean ada = false;
        for (int i = 0; i < 60 && !ada; i++) {
            Thread.sleep(1000);
            ada = sh("cmd notification list").contains("|" + sms + "|");
        }
        assumeTrue("Emulator tidak menampilkan notifikasi SMS", ada);
        assertNotNull(NotifBankListener.tersambung);
        for (StatusBarNotification s : NotifBankListener.tersambung.getActiveNotifications())
            assertNotEquals(sms, s.getPackageName());
    }

    private AccessibilityNodeInfo centang(String label) {
        AccessibilityNodeInfo akar = ins.getUiAutomation().getRootInActiveWindow();
        if (akar == null) return null;
        for (AccessibilityNodeInfo n : akar.findAccessibilityNodeInfosByText(label)) {
            if (n.getText() == null || !label.contentEquals(n.getText())) continue;
            AccessibilityNodeInfo induk = n;
            for (int i = 0; i < 4 && induk != null; i++) {
                AccessibilityNodeInfo k = kotak(induk);
                if (k != null) return k;
                induk = induk.getParent();
            }
        }
        return null;
    }

    private static AccessibilityNodeInfo kotak(AccessibilityNodeInfo n) {
        if (n == null) return null;
        if (n.isCheckable()) return n;
        for (int i = 0; i < n.getChildCount(); i++) {
            AccessibilityNodeInfo k = kotak(n.getChild(i));
            if (k != null) return k;
        }
        return null;
    }

    private static void tulis(AccessibilityNodeInfo n, StringBuilder o) {
        if (n == null) return;
        if (n.getText() != null || n.isCheckable())
            o.append(n.getClassName()).append(" [").append(n.getText()).append("] centang=").append(n.isChecked()).append(" aktif=").append(n.isEnabled()).append('\n');
        for (int i = 0; i < n.getChildCount(); i++) tulis(n.getChild(i), o);
    }

    @Test
    public void aplikasiTerbukaTanpaCrash() throws Exception {
        // Bukan ActivityScenario: ia menunggu layar benar-benar diam, padahal halaman web terus bergerak.
        c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        AtomicReference<MainActivity> tampil = new AtomicReference<>();
        for (int i = 0; i < 60 && tampil.get() == null; i++) {
            Thread.sleep(500);
            ins.runOnMainSync(() -> tampil.set(yangTampil()));
        }
        assertNotNull("Aplikasi tidak tampil", tampil.get());
        Thread.sleep(6000);
        ins.runOnMainSync(() -> {
            assertNotNull("Aplikasi tertutup sendiri", yangTampil());
            assertNotNull(tampil.get().getBridge());
            assertNotNull(tampil.get().getBridge().getPlugin("NotifBank"));
            tampil.get().finish();
        });
    }

    private static MainActivity yangTampil() {
        for (Activity a : ActivityLifecycleMonitorRegistry.getInstance().getActivitiesInStage(Stage.RESUMED))
            if (a instanceof MainActivity) return (MainActivity) a;
        return null;
    }
}
