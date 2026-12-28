package com.leosiqra.app;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Membaca teks satu notifikasi bank/e-wallet menjadi transaksi. Java murni (tanpa kelas
// Android) supaya bisa diuji di komputer: PembacaTransaksiTest.
//
// Semua keputusan diambil DI HP. Yang keluar dari sini hanya jenis, nominal, dan nama
// toko/penerima; teks asli, saldo, dan nomor rekening tidak ikut. Notifikasi yang
// menyebut OTP/kode, promo, atau transaksi gagal dibuang. Kalau ragu, hasilnya null:
// lebih baik terlewat daripada salah catat.
final class PembacaTransaksi {

    static final class Hasil {
        final boolean masuk;
        final double nominal;
        final String catatan; // nama toko/pengirim/penerima, boleh kosong
        final boolean mungkinTransfer; // bisa jadi cuma pindah uang antar rekening sendiri

        Hasil(boolean masuk, double nominal, String catatan, boolean mungkinTransfer) {
            this.masuk = masuk;
            this.nominal = nominal;
            this.catatan = catatan;
            this.mungkinTransfer = mungkinTransfer;
        }
    }

    private PembacaTransaksi() { }

    private static Pattern p(String re) {
        return Pattern.compile(re, Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    }

    // "Kode" yang wajar ada di notifikasi transaksi, bukan kode rahasia.
    private static final String KODE_BIASA =
        "(?!\\s+(?:transaksi|referensi|ref|pembayaran|bayar|booking|pesanan|merchant|toko|bank|voucher|promo|swift|billing|va|pelanggan|reference)\\b)";
    private static final Pattern RAHASIA = p(
        "(?<![\\p{L}])o[ .-]?t[ .-]?p(?![\\p{L}])|\\bm-?token\\b|\\btac\\b|passcode|one[- ]?time|\\bkode\\s+(?:verifikasi|otorisasi|otentikasi|autentikasi|rahasia|akses|aktivasi|keamanan|unik|masuk|login|token|sms|pin|anda|kamu)\\b"
            + "|(?:verification|security|login|access|auth\\w*)\\s+code|\\b(?:jangan|do not|don't|never)\\b.{0,40}\\b(?:kode|code|pin|password|sandi)\\b"
            + "|\\b(?:kode|code)\\b" + KODE_BIASA + "[^\\n]{0,40}?(?<![\\d.,])\\d{4,8}(?![\\d.,]*\\d)|(?<![\\d.,])\\d{4,8}\\b[^\\n\\d]{0,30}\\b(?:kode|code)\\b" + KODE_BIASA
            + "|\\bpin\\s+(?:sementara|baru|anda|kamu|transaksi)\\b|\\bpin\\s*[:=]?\\s*\\d{4,6}\\b|\\b(?:masukkan|enter)\\b.{0,30}\\b(?:kode|code|pin)\\b"
            + "|\\b(?:berlaku|valid|expires?)\\b.{0,20}\\b\\d{1,2}\\s*(?:menit|detik|minutes?|mins?|seconds?)\\b");
    private static final Pattern BATAL = p(
        "\\bgagal\\b|\\bditolak\\b|dibatalkan|kedaluwarsa|kadaluarsa|\\bexpired\\b|\\bfailed\\b|declined|menunggu|\\bpending\\b|sedang diproses|jatuh tempo"
            + "|belum (?:di)?bayar|segera (?:bayar|lunasi|selesaikan)|selesaikan pembayaran|\\btidak berhasil\\b|permintaan (?:uang|dana|pembayaran)|meminta (?:uang|dana)|minta (?:uang|dana)");
    private static final Pattern PROMO = p(
        "\\bhingga\\b|\\bs/d\\b|\\bs\\.d\\b|\\byuk\\b|\\bayo\\b|buruan|\\bklaim\\b|menangkan|\\bajukan\\b|menanti|\\bmulai (?:dari )?rp|\\bcuma\\b|\\bhanya rp|\\bpromo\\b|\\bdiskon\\b|dapatkan"
            + "|\\bup to\\b|limit (?:kamu|anda)|kesempatan|gratis ongkir|minimal (?:transaksi|belanja|top)|min\\. ?(?:transaksi|belanja)");

    private static final Pattern NOMINAL = p("(?:\\brp|\\bidr)\\.?\\s*([0-9][0-9.,]*)(?:\\s*(rb|ribu|jt|juta)\\b)?");
    // Nominal yang didahului kata ini bukan nilai transaksinya.
    private static final Pattern BUKAN_NILAI = p(
        "(?:saldo(?: [^\\s0-9]+){0,3}|sisa(?: [^\\s0-9]+){0,2}|limit(?: [^\\s0-9]+){0,2}|biaya(?: [^\\s0-9]+){0,2}|fee|admin|ongkir|potongan|cashback|koin|poin|bonus)\\s*[:=]?\\s*(?:sebesar\\s*)?$");
    private static final Pattern NILAI_UTAMA = p("(?:top ?-?up|isi|tambah)\\s+saldo[^0-9]{0,25}$");

    private static final Pattern KELUAR_PASTI = p(
        "\\b(?:dipotong|didebit|terdebit|didebet|terdebet|terpotong)\\b|\\b(?:kamu|anda|you)\\s+(?:telah |sudah |berhasil |baru saja |have )*(?:meng)?(?:irim|kirim|transfer|membayar|bayar|sent|paid)"
            + "|\\b(?:berhasil|sukses)\\s+(?:mengirim|kirim|transfer|membayar|bayar)\\b|\\btransfer keluar\\b|\\b(?:uang|dana) keluar\\b");
    private static final Pattern MASUK = p(
        "\\b(?:menerima|terima (?:uang|dana|transfer)|uang masuk|dana masuk|transfer(?:an)? masuk|dikreditkan|terkredit|refund|pengembalian (?:dana|uang)|incoming|received|isi saldo)\\b"
            + "|\\b(?:mengirimkan|mengirim|mengirimi)\\b|\\bmasuk ke (?:rekening|saldo|akun|kantong)|\\bditambahkan ke\\b|\\btransaksi (?:kredit|cr)\\b"
            + "|\\b(?:uang|dana|transfer|rp\\s?[0-9.,]+)\\s+(?:telah |sudah |berhasil )*diterima\\b|\\bcashback\\b.{0,40}\\b(?:masuk|diterima|berhasil)\\b");
    private static final Pattern KELUAR = p(
        "\\b(?:pembayaran|bayar|membayar|dibayar|pembelian|belanja|transfer|terkirim|dikirim|debit|debet|tarik tunai|penarikan|transaksi|qris|autodebet|paid|payment|purchase|sent|withdrawal)\\b");
    private static final Pattern TOPUP = p("\\btop ?-?up\\b|\\bisi (?:ulang )?saldo\\b");
    private static final Pattern PINDAH = p("\\btransfer(?:an)?\\b|\\btop ?-?up\\b|\\bisi (?:ulang )?saldo\\b|\\bmengirim(?:kan)?\\b|tarik tunai|penarikan|bi-?fast");

    private static final String BATAS =
        "(?=\\s+(?:pada|tgl|tanggal|sebesar|senilai|melalui|via|telah|sudah|berhasil|sukses|dengan|menggunakan|pakai|untuk|ref|no|jam|pukul|on|using|successful|dari|from|ke)\\b|\\s*(?:\\bRp|\\bIDR|[\\n,;:!?()|]|\\.(?:\\s|$)|\\d{1,2}[/:.-]\\d{2})|\\s*$)";
    private static final Pattern TUJUAN = p("\\b(?:ke|kepada|di|to|at)\\s+([\\p{L}0-9][\\p{L}0-9 &'._*/-]{1,60}?)" + BATAS);
    private static final Pattern ASAL = p("\\b(?:dari|from|melalui|via)\\s+([\\p{L}0-9][\\p{L}0-9 &'._*/-]{1,60}?)" + BATAS);
    private static final Pattern PENGIRIM = p("(?:^|\\n)\\s*([\\p{L}][\\p{L} .']{1,40}?)\\s+(?:telah |sudah |baru saja )?(?:mengirimkan|mengirimi|mengirim)\\b");
    private static final Pattern BUKAN_NAMA = p(
        "^(?:sini|aplikasi|rekening|rek|saldo|kantong|akun|dompet|nomor|no|kartu|detail|riwayat|hp|kamu|anda|mu|sumber|tabungan|merchant)\\b.*|^bank$|^[\\W\\d]+$");

    static Hasil baca(String judul, String isi, boolean dompet) {
        String t = rapikan(judul) + "\n" + rapikan(isi);
        if (t.length() > 1200) t = t.substring(0, 1200);
        if (RAHASIA.matcher(t).find() || BATAL.matcher(t).find() || PROMO.matcher(t).find()) return null;

        double nominal = nominal(t);
        if (nominal <= 0) return null;

        boolean masuk;
        if (KELUAR_PASTI.matcher(t).find()) masuk = false;
        // Top up: di dompet uangnya masuk, di aplikasi bank uangnya keluar ke dompet.
        else if (TOPUP.matcher(t).find()) masuk = dompet;
        else if (MASUK.matcher(t).find()) masuk = true;
        else if (KELUAR.matcher(t).find()) masuk = false;
        else return null;

        return new Hasil(masuk, nominal, catatan(t, masuk), PINDAH.matcher(t).find());
    }

    private static String rapikan(String s) {
        return s == null ? "" : s.replaceAll("[\\u00A0\\u2000-\\u200B\\u202F\\uFEFF]", " ").replaceAll("[ \\t]+", " ").trim();
    }

    private static double nominal(String t) {
        Matcher m = NOMINAL.matcher(t);
        while (m.find()) {
            String sebelum = t.substring(Math.max(0, m.start() - 45), m.start());
            if (BUKAN_NILAI.matcher(sebelum).find() && !NILAI_UTAMA.matcher(sebelum).find()) continue;
            double v = angka(m.group(1), m.group(2));
            if (v > 0 && v < 1e12) return v;
        }
        return 0;
    }

    // "50.000", "50,000.00", "50.000,00", "100.000.00" (OVO), "1,5 juta".
    static double angka(String mentah, String satuan) {
        String s = mentah.replaceAll("[.,]+$", "");
        try {
            if (satuan != null) {
                double kali = satuan.toLowerCase(Locale.ROOT).startsWith("j") ? 1e6 : 1e3;
                return Math.round(Double.parseDouble(s.replace(',', '.')) * kali);
            }
            String desimal = "0";
            Matcher d = Pattern.compile("[.,](\\d{1,2})$").matcher(s);
            if (d.find()) {
                desimal = d.group(1);
                s = s.substring(0, d.start());
            }
            return Double.parseDouble(s.replaceAll("[.,]", "") + "." + desimal);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private static String catatan(String t, boolean masuk) {
        if (masuk) {
            String n = nama(PENGIRIM.matcher(t));
            return n.isEmpty() ? nama(ASAL.matcher(t)) : n;
        }
        return nama(TUJUAN.matcher(t));
    }

    private static String nama(Matcher m) {
        while (m.find()) {
            // Nomor rekening/HP/kartu tidak ikut dikirim.
            String n = m.group(1).replaceAll("[0-9*xX.-]*\\d{4,}[0-9*xX.-]*", " ").replaceAll("\\*+", " ").replaceAll("\\s+", " ").trim();
            if (n.length() < 2 || BUKAN_NAMA.matcher(n).matches()) continue;
            return n.length() > 60 ? n.substring(0, 60).trim() : n;
        }
        return "";
    }
}
