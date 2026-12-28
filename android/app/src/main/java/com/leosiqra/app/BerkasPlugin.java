package com.leosiqra.app;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

@CapacitorPlugin(name = "Berkas")
public class BerkasPlugin extends Plugin {

    private WebView halamanCetak;

    @PluginMethod
    public void simpan(PluginCall call) {
        byte[] isi = isiBerkas(call);
        if (isi == null) return;
        String nama = namaAman(call.getString("nama"));
        String mime = call.getString("mime", "application/octet-stream");
        try {
            JSObject hasil = new JSObject();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                simpanKeHp(isi, nama, mime);
                String pesan = call.getString("pesan");
                if (pesan != null) {
                    getActivity().runOnUiThread(() -> Toast.makeText(getContext(), pesan, Toast.LENGTH_LONG).show());
                }
                hasil.put("cara", "simpan");
            } else {
                kirim(tulisSementara(isi, nama), mime, null, nama);
                hasil.put("cara", "bagikan");
            }
            call.resolve(hasil);
        } catch (Exception e) {
            call.reject("Berkas gagal disimpan.", "GAGAL", e);
        }
    }

    @PluginMethod
    public void bagikan(PluginCall call) {
        try {
            String judul = call.getString("judul");
            String teks = call.getString("teks");
            if (call.getString("data") == null) {
                if (teks == null || teks.isEmpty()) {
                    call.reject("Tidak ada yang dibagikan.", "KOSONG");
                    return;
                }
                kirim(null, "text/plain", teks, judul);
            } else {
                byte[] isi = isiBerkas(call);
                if (isi == null) return;
                String nama = namaAman(call.getString("nama"));
                kirim(tulisSementara(isi, nama), call.getString("mime", "application/octet-stream"), teks, judul);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Berkas gagal dibagikan.", "GAGAL", e);
        }
    }

    @PluginMethod
    public void cetak(PluginCall call) {
        String html = call.getString("html");
        String judul = call.getString("judul", "Leosiqra");
        getActivity().runOnUiThread(() -> {
            if (html == null) {
                cetakHalaman(getBridge().getWebView(), judul);
                call.resolve();
                return;
            }
            halamanCetak = new WebView(getContext());
            halamanCetak.setWebViewClient(new WebViewClient() {
                private boolean sudah = false;

                @Override
                public void onPageFinished(WebView view, String url) {
                    if (sudah) return;
                    sudah = true;
                    cetakHalaman(view, judul);
                    call.resolve();
                }
            });
            halamanCetak.loadDataWithBaseURL("https://www.leosiqra.com/", html, "text/html", "UTF-8", null);
        });
    }

    private void cetakHalaman(WebView view, String judul) {
        PrintManager pencetak = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
        if (pencetak == null) return;
        PrintAttributes ukuran = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
        pencetak.print(judul, view.createPrintDocumentAdapter(judul), ukuran);
    }

    private byte[] isiBerkas(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("Isi berkas kosong.", "KOSONG");
            return null;
        }
        try {
            return Base64.decode(data, Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            call.reject("Isi berkas tidak valid.", "TIDAK_VALID", e);
            return null;
        }
    }

    static String namaAman(String nama) {
        String bersih = nama == null ? "" : nama.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "-").replaceAll("^\\.+", "").trim();
        if (bersih.isEmpty()) return "leosiqra";
        return bersih.length() > 120 ? bersih.substring(bersih.length() - 120) : bersih;
    }

    private void simpanKeHp(byte[] isi, String nama, String mime) throws IOException {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw new IOException("Android terlalu lama");
        boolean gambar = mime.startsWith("image/");
        ContentResolver penyimpanan = getContext().getContentResolver();
        ContentValues data = new ContentValues();
        data.put(MediaStore.MediaColumns.DISPLAY_NAME, nama);
        data.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        data.put(MediaStore.MediaColumns.RELATIVE_PATH, gambar ? Environment.DIRECTORY_PICTURES + "/Leosiqra" : Environment.DIRECTORY_DOWNLOADS);
        data.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri tujuan = penyimpanan.insert(gambar ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI, data);
        if (tujuan == null) throw new IOException("Tempat penyimpanan tidak tersedia");
        try (OutputStream keluar = penyimpanan.openOutputStream(tujuan)) {
            if (keluar == null) throw new IOException("Berkas tidak bisa ditulis");
            keluar.write(isi);
        } catch (IOException e) {
            penyimpanan.delete(tujuan, null, null);
            throw e;
        }
        data.clear();
        data.put(MediaStore.MediaColumns.IS_PENDING, 0);
        penyimpanan.update(tujuan, data, null, null);
    }

    private Uri tulisSementara(byte[] isi, String nama) throws IOException {
        File folder = new File(getContext().getCacheDir(), "bagikan");
        if (!folder.exists() && !folder.mkdirs()) throw new IOException("Folder sementara gagal dibuat");
        File[] lama = folder.listFiles();
        long batas = System.currentTimeMillis() - 3_600_000L;
        if (lama != null) {
            for (File f : lama) if (f.lastModified() < batas) f.delete();
        }
        File berkas = new File(folder, nama);
        try (FileOutputStream keluar = new FileOutputStream(berkas)) {
            keluar.write(isi);
        }
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", berkas);
    }

    private void kirim(Uri berkas, String mime, String teks, String judul) {
        Intent isi = new Intent(Intent.ACTION_SEND);
        isi.setType(mime);
        if (teks != null && !teks.isEmpty()) isi.putExtra(Intent.EXTRA_TEXT, teks);
        if (judul != null) isi.putExtra(Intent.EXTRA_SUBJECT, judul);
        if (berkas != null) {
            isi.putExtra(Intent.EXTRA_STREAM, berkas);
            isi.setClipData(ClipData.newRawUri(null, berkas));
            isi.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        }
        Intent pilihan = Intent.createChooser(isi, judul);
        getActivity().runOnUiThread(() -> getActivity().startActivity(pilihan));
    }
}
