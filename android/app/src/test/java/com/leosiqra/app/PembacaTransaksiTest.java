package com.leosiqra.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import org.junit.Test;

// Contoh OVO, DANA, GoPay, dan ShopeePay diambil dari dataset github.com/moneytoring/moneytoring;
// contoh bank di bawahnya dikarang, belum dicocokkan dengan notifikasi asli.
public class PembacaTransaksiTest {
    private static void cek(boolean dompet, String judul, String isi, boolean masuk, double nominal, String catatan) {
        PembacaTransaksi.Hasil h = PembacaTransaksi.baca(judul, isi, dompet);
        assertNotNull(isi, h);
        assertEquals(isi, masuk, h.masuk);
        assertEquals(isi, nominal, h.nominal, 0.001);
        assertEquals(isi, catatan, h.catatan);
    }

    private static void buang(String judul, String isi) {
        assertNull(isi, PembacaTransaksi.baca(judul, isi, false));
        assertNull(isi, PembacaTransaksi.baca(judul, isi, true));
    }

    @Test
    public void dompetDigital() {
        cek(true, "OVO", "Top up sebesar Rp100.000 melalui BANK BRI, telah berhasil", true, 100000, "BANK BRI");
        cek(true, "OVO", "Loremipsum mengirimkan dana sebesar Rp 10.000 melalui aplikasi OVO", true, 10000, "Loremipsum");
        cek(true, "OVO", "Transfer Rp100.000.00 ke HAXIM berhasil. Kamu dikenakan biaya transaksi Rp5.000", false, 100000, "HAXIM");
        cek(true, "OVO", "Rp1.000 telah dipotong dari OVO Cash untuk biaya top up dari BANK BRI", false, 1000, "");
        cek(true, "DANA", "Berhasil top up saldo Rp20.000 dari BRI BANK RAKYAT INDONESIA. Lihat detailnya di sini!", true, 20000, "BRI BANK RAKYAT INDONESIA");
        cek(true, "GoPay", "Top up saldo sebesar Rp10.000 via ATM Bersama Permata berhasil.", true, 10000, "ATM Bersama Permata");
        cek(true, "Isi saldo", "Isi saldo ABC123 sebesar Rp10.000 telah ditambahkan ke\nShopeePay-mu. Saldo saat ini Rp140.329", true, 10000, "");
        cek(true, "DANA", "Kamu mengirim Rp50.000 ke Budi", false, 50000, "Budi");
    }

    @Test
    public void bank() {
        cek(false, "BCA", "Transaksi debit Rp 45.000 di KOPI KENANGAN 28/10 12:30", false, 45000, "KOPI KENANGAN");
        cek(false, "Transfer Berhasil", "Transfer Rp1.250.000,00 ke BUDI SANTOSO 1234567890 berhasil", false, 1250000, "BUDI SANTOSO");
        cek(false, "Dana masuk", "Anda menerima transfer Rp2.500.000 dari SITI AMINAH pada 27/12/2026. Saldo Rp9.000.000", true, 2500000, "SITI AMINAH");
        cek(false, "Pembayaran QRIS", "Pembayaran QRIS IDR 27,500.00 di WARUNG BU TINI berhasil", false, 27500, "WARUNG BU TINI");
        cek(false, "Info", "Saldo Anda Rp5.000.000. Pembayaran Rp75.000 ke PLN berhasil", false, 75000, "PLN");
        cek(false, "Top Up", "Top Up GoPay Rp50.000 berhasil", false, 50000, "");
        cek(false, "Tarik Tunai", "Tarik tunai Rp300.000 berhasil", false, 300000, "");
    }

    @Test
    public void rahasiaPromoDanGagalDibuang() {
        buang("BCA", "Kode OTP 123456 untuk transaksi Rp50.000");
        buang("Livin", "123456 adalah kode verifikasi pembayaran Rp100.000. Berlaku 3 menit");
        buang("Bank", "Pembayaran Rp90.000. Jangan berikan kode 882211 kepada siapa pun");
        buang("Bank", "Your verification code is 443322 for payment IDR 20,000");
        buang("Promo", "Cashback hingga Rp50.000 untuk pembayaran QRIS");
        buang("GoPay", "Yuk bayar tagihan, hemat Rp10.000!");
        buang("Bank", "Transfer Rp100.000 ke BUDI gagal");
        buang("Bank", "Tagihan Rp250.000 jatuh tempo besok");
        buang("DANA", "Budi meminta uang Rp50.000");
        buang("BCA", "Selamat pagi, ada fitur baru di aplikasi");
        buang("BCA", "Login berhasil dari perangkat baru");
        buang("BCA", "Saldo Anda Rp1.000.000");
    }

    @Test
    public void angka() {
        assertEquals(100000, PembacaTransaksi.angka("100.000.00", null), 0.001);
        assertEquals(1234567.89, PembacaTransaksi.angka("1.234.567,89", null), 0.001);
        assertEquals(1500000, PembacaTransaksi.angka("1,5", "juta"), 0.001);
        assertEquals(500, PembacaTransaksi.angka("500", null), 0.001);
        assertEquals(25000, PembacaTransaksi.angka("25.000.", null), 0.001);
    }
}
