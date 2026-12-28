package com.leosiqra.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeFalse;
import static org.junit.Assume.assumeTrue;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.webkit.WebView;

import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry;
import androidx.test.runner.lifecycle.Stage;

import org.junit.After;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.FileInputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Consumer;

@RunWith(AndroidJUnit4.class)
public class AplikasiTest {

    private final Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();

    @After
    public void nyalakanInternet() throws Exception {
        perintah("svc wifi enable");
        perintah("svc data enable");
    }

    @Test
    public void tanpaInternetMunculHalamanGalatLaluPulih() throws Exception {
        hapusSimpananOffline();
        perintah("svc wifi disable");
        perintah("svc data disable");
        SystemClock.sleep(4000);
        try (ActivityScenario<MainActivity> layar = ActivityScenario.launch(MainActivity.class)) {
            tungguAlamat(layar, "https://localhost/galat.html", 60);
            tungguHasil(layar, "document.querySelector('button')!==null", "true", 20);
            if (!webViewCukupBaru(layar)) return;
            perintah("svc wifi enable");
            perintah("svc data enable");
            SystemClock.sleep(8000);
            jalankan(layar, "document.getElementById('ulang') && document.getElementById('ulang').click()");
            tungguAlamat(layar, "https://www.leosiqra.com/", 90);
        }
    }

    @Test
    public void webViewLamaDimintaPerbarui() throws Exception {
        try (ActivityScenario<MainActivity> layar = ActivityScenario.launch(MainActivity.class)) {
            assumeFalse(webViewCukupBaru(layar));
            tungguAlamat(layar, "https://localhost/galat.html", 60);
            tungguHasil(layar, "lama", "true", 20);
        }
    }

    @Test
    public void simpanBerkasMasukFolderDownload() throws Exception {
        String nama = "uji-leosiqra-" + System.currentTimeMillis() + ".csv";
        try (ActivityScenario<MainActivity> layar = ActivityScenario.launch(MainActivity.class)) {
            assumeTrue(webViewCukupBaru(layar));
            tungguAlamat(layar, "https://www.leosiqra.com/", 90);
            tungguHasil(layar, "typeof window.Capacitor?.nativePromise", "\"function\"", 60);
            jalankan(layar, "sessionStorage.removeItem('uji');window.Capacitor.nativePromise('Berkas','simpan',{nama:'" + nama + "',mime:'text/csv',data:'YSxiCjEsMgo='}).then(r=>sessionStorage.setItem('uji',r.cara),e=>sessionStorage.setItem('uji','galat '+e.message))");
            tungguHasil(layar, "sessionStorage.getItem('uji')", "\"simpan\"", 30);
        }
        try (Cursor isi = context.getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                new String[]{MediaStore.MediaColumns.SIZE}, MediaStore.MediaColumns.DISPLAY_NAME + "=?", new String[]{nama}, null)) {
            assertNotNull(isi);
            assertTrue("Berkas tidak ada di Download", isi.moveToFirst());
            assertEquals(8, isi.getLong(0));
        }
    }

    @Test
    public void pintasanIkonSampaiKeHalaman() throws Exception {
        Intent pintasan = new Intent(context, MainActivity.class).setAction(Intent.ACTION_VIEW).setData(Uri.parse("leosiqra://buka/scan"));
        try (ActivityScenario<MainActivity> layar = ActivityScenario.launch(pintasan)) {
            assumeTrue(webViewCukupBaru(layar));
            tungguAlamat(layar, "https://www.leosiqra.com/", 90);
            tungguHasil(layar, "typeof window.Capacitor?.nativePromise", "\"function\"", 60);
            jalankan(layar, "window.Capacitor.nativePromise('App','getLaunchUrl',{}).then(r=>sessionStorage.setItem('ujiAlamat',r.url))");
            tungguHasil(layar, "sessionStorage.getItem('ujiAlamat')", "\"leosiqra://buka/scan\"", 30);
        }
    }

    @Test
    public void namaBerkasDibersihkan() {
        assertEquals("-..-rahasia.csv", BerkasPlugin.namaAman("../../rahasia.csv"));
        assertEquals("leosiqra", BerkasPlugin.namaAman("  "));
        assertEquals("a-b.png", BerkasPlugin.namaAman("a/b.png"));
    }

    private void hapusSimpananOffline() throws Exception {
        try (ActivityScenario<MainActivity> layar = ActivityScenario.launch(MainActivity.class)) {
            if (!webViewCukupBaru(layar)) return;
            tungguAlamat(layar, "https://www.leosiqra.com/", 90);
            SystemClock.sleep(3000);
            jalankan(layar, "sessionStorage.removeItem('ujiBersih');Promise.all([navigator.serviceWorker.getRegistrations().then(r=>Promise.all(r.map(x=>x.unregister()))),caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))]).then(()=>sessionStorage.setItem('ujiBersih','ya'))");
            tungguHasil(layar, "sessionStorage.getItem('ujiBersih')", "\"ya\"", 30);
        }
    }

    private boolean webViewCukupBaru(ActivityScenario<MainActivity> layar) {
        AtomicReference<Boolean> hasil = new AtomicReference<>(false);
        diLayar(a -> hasil.set(a.getBridge().isMinimumWebViewInstalled()));
        return hasil.get();
    }

    private void tungguAlamat(ActivityScenario<MainActivity> layar, String awal, int detik) {
        String terakhir = null;
        long batas = SystemClock.uptimeMillis() + detik * 1000L;
        while (SystemClock.uptimeMillis() < batas) {
            AtomicReference<String> alamat = new AtomicReference<>();
            diLayar(a -> {
                WebView w = a.getBridge().getWebView();
                if (w.getProgress() == 100) alamat.set(w.getUrl());
            });
            terakhir = alamat.get();
            if (terakhir != null && terakhir.startsWith(awal)) return;
            SystemClock.sleep(500);
        }
        throw new AssertionError("Alamat terakhir " + terakhir + ", harusnya " + awal);
    }

    private void tungguHasil(ActivityScenario<MainActivity> layar, String js, String harapan, int detik) throws Exception {
        String terakhir = null;
        long batas = SystemClock.uptimeMillis() + detik * 1000L;
        while (SystemClock.uptimeMillis() < batas) {
            terakhir = jalankan(layar, js);
            if (harapan.equals(terakhir)) return;
            SystemClock.sleep(500);
        }
        throw new AssertionError(js + " = " + terakhir + ", harusnya " + harapan);
    }

    private String jalankan(ActivityScenario<MainActivity> layar, String js) throws Exception {
        CountDownLatch selesai = new CountDownLatch(1);
        AtomicReference<String> hasil = new AtomicReference<>();
        diLayar(a -> a.getBridge().getWebView().evaluateJavascript(js, nilai -> {
            hasil.set(nilai);
            selesai.countDown();
        }));
        selesai.await(15, TimeUnit.SECONDS);
        return hasil.get();
    }

    private static void diLayar(Consumer<MainActivity> kerja) {
        for (int i = 0; i < 60; i++) {
            AtomicReference<MainActivity> tampil = new AtomicReference<>();
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                for (Activity a : ActivityLifecycleMonitorRegistry.getInstance().getActivitiesInStage(Stage.RESUMED))
                    if (a instanceof MainActivity) tampil.set((MainActivity) a);
                if (tampil.get() != null) kerja.accept(tampil.get());
            });
            if (tampil.get() != null) return;
            SystemClock.sleep(500);
        }
        throw new AssertionError("Aplikasi tidak tampil");
    }

    private static void perintah(String cmd) throws Exception {
        try (ParcelFileDescriptor fd = InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand(cmd);
             FileInputStream masuk = new FileInputStream(fd.getFileDescriptor())) {
            byte[] sampah = new byte[1024];
            while (masuk.read(sampah) > 0) { }
        }
    }
}
