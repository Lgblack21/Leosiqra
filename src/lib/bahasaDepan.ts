'use client';

import { useSyncExternalStore } from 'react';

// Bahasa untuk layar depan aplikasi (layar kunci, layar masuk, halaman kata sandi).
// Tahap pertama: hanya layar-layar ini. Isi aplikasi lainnya masih bahasa Indonesia
// (menerjemahkan seluruh aplikasi = pekerjaan terpisah yang lebih besar).
import type { Bahasa } from './bahasa/jenis';
export type { Bahasa };
export const DAFTAR_BAHASA: { kode: Bahasa; label: string; nama: string }[] = [
  { kode: 'id', label: 'ID', nama: 'Bahasa Indonesia' },
  { kode: 'en', label: 'EN', nama: 'English' },
  { kode: 'zh', label: '中文', nama: '中文 (简体)' },
];

const KEY = 'leosiqra_bahasa';
const EVENT = 'leosiqra:bahasa';

export const bacaBahasa = (): Bahasa => {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'en' || v === 'zh' ? v : 'id';
  } catch {
    return 'id';
  }
};
// Salinan di cookie supaya server (same-origin) tahu bahasa jawaban AI. Sumbernya tetap localStorage.
const tulisCookie = (b: Bahasa) => {
  try {
    const aman = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${KEY}=${b}; Path=/; Max-Age=31536000; SameSite=Lax${aman}`;
  } catch {
    // cookie diblokir: jawaban AI memakai bahasa Indonesia
  }
};
// Sekali saat dibuka: pilihan yang dibuat sebelum cookie ini ada ikut tersalin, dan masa berlakunya diperpanjang.
if (typeof window !== 'undefined' && bacaBahasa() !== 'id') tulisCookie(bacaBahasa());

export function setBahasa(b: Bahasa) {
  try {
    localStorage.setItem(KEY, b);
  } catch {
    // penyimpanan penuh/diblokir: tetap ganti untuk sesi ini
  }
  tulisCookie(b);
  window.dispatchEvent(new Event(EVENT));
}
const langganan = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
};
export const useBahasa = () => useSyncExternalStore(langganan, bacaBahasa, () => 'id' as Bahasa);

const KAMUS = {
  bantuan1: {
    id: 'Lupa kata sandi? Ketuk Masuk, lalu Reset Password. Tautan pengaturan ulang dikirim ke email terdaftar.',
    en: 'Forgot your password? Tap Log In, then Reset Password. A reset link is sent to your registered email.',
    zh: '忘记密码？点击“登录”，然后“重置密码”。重置链接会发送到你的注册邮箱。',
  },
  bantuan2: {
    id: 'Ganti HP? Masuk di HP baru, lalu setujui dari HP lama atau pakai kode yang dikirim ke email.',
    en: 'New phone? Log in on it, then approve from your old phone or use the code sent to your email.',
    zh: '换手机了？在新手机上登录，然后在旧手机上批准，或使用发送到邮箱的验证码。',
  },
  bantuan3: {
    id: 'Leosiqra tidak pernah meminta PIN bank, OTP, atau kata sandimu lewat chat maupun telepon.',
    en: 'Leosiqra never asks for your bank PIN, OTP or password by chat or phone.',
    zh: 'Leosiqra 绝不会通过聊天或电话索要你的银行 PIN、验证码或密码。',
  },
  hubungiKami: { id: 'Masih butuh bantuan? Hubungi kami', en: 'Still need help? Contact us', zh: '仍需帮助？联系我们' },
  pusatBantuan: { id: 'Pusat Bantuan', en: 'Help Center', zh: '帮助中心' },
  bahasa: { id: 'Bahasa', en: 'Language', zh: '语言' },
  halo: { id: 'Halo,', en: 'Hello,', zh: '你好，' },
  gantiAkun: { id: 'Ganti Akun', en: 'Switch Account', zh: '切换账户' },
  masuk: { id: 'Masuk', en: 'Log In', zh: '登录' },
  buatAkun: { id: 'Buat Akun', en: 'Create Account', zh: '注册账户' },
  selamatDatang: { id: 'Selamat datang di', en: 'Welcome to', zh: '欢迎使用' },
  ajakan: {
    id: 'Catat pemasukan, pengeluaran, dan tabunganmu di satu tempat.',
    en: 'Track your income, spending and savings in one place.',
    zh: '在一个地方记录你的收入、支出和储蓄。',
  },
  pakaiBio: { id: 'Pakai {bio}', en: 'Use {bio}', zh: '使用{bio}' },
  layananLain: { id: 'Layanan Lainnya', en: 'Other Services', zh: '其他服务' },
  segera: { id: 'Buka dari dalam aplikasi', en: 'Open them inside the app', zh: '登录后在应用内使用' },
  tentang: { id: 'Tentang Leosiqra', en: 'About Leosiqra', zh: '关于 Leosiqra' },
  tentangIsi: {
    id: 'Leosiqra adalah aplikasi pencatat keuangan pribadi: catat transaksi, pantau saldo semua rekening, tabungan, investasi, utang-piutang, dan tanya Leo, asisten AI-nya. Leosiqra bukan bank dan bukan layanan pembayaran, jadi tidak memegang uangmu.',
    en: 'Leosiqra is a personal finance tracker: record transactions, follow the balance of every account, savings, investments and debts, and ask Leo, its AI assistant. Leosiqra is not a bank or a payment service, so it never holds your money.',
    zh: 'Leosiqra 是一款个人记账应用：记录收支，查看所有账户余额、储蓄、投资和借贷，还可以询问 AI 助手 Leo。Leosiqra 不是银行，也不是支付服务，不会保管你的钱。',
  },
  versi: { id: 'Versi', en: 'Version', zh: '版本' },
  tutup: { id: 'Tutup', en: 'Close', zh: '关闭' },
  kataSandi: { id: 'Kata sandi', en: 'Password', zh: '密码' },
  sandiPlaceholder: { id: 'Kata sandi akun Leosiqra', en: 'Your Leosiqra password', zh: 'Leosiqra 账户密码' },
  resetSandi: { id: 'Reset Password', en: 'Reset Password', zh: '重置密码' },
  kembali: { id: 'Kembali', en: 'Back', zh: '返回' },
  lihatSandi: { id: 'Tampilkan kata sandi', en: 'Show password', zh: '显示密码' },
  sembunyiSandi: { id: 'Sembunyikan kata sandi', en: 'Hide password', zh: '隐藏密码' },
  sandiSalah: { id: 'Kata sandi salah.', en: 'Wrong password.', zh: '密码错误。' },
  masukkanSandi: { id: 'Masukkan kata sandi untuk melanjutkan.', en: 'Enter your password to continue.', zh: '请输入密码以继续。' },
  bioGagal: { id: '{bio} belum berhasil. Pakai kata sandi.', en: "{bio} didn't work. Use your password.", zh: '{bio} 未成功，请使用密码。' },
  sandiButuhNet: {
    id: 'Kata sandi butuh internet. Sambungkan dulu, lalu coba lagi.',
    en: 'Password login needs internet. Connect and try again.',
    zh: '密码登录需要网络，请连接后重试。',
  },
  sandiButuhNetBio: {
    id: 'Kata sandi butuh internet. Tanpa internet, masuk pakai {bio}.',
    en: 'Password login needs internet. Offline, use {bio}.',
    zh: '密码登录需要网络。离线时请使用{bio}。',
  },
  butuhNet: { id: 'Butuh internet. Sambungkan dulu, lalu coba lagi.', en: 'Internet needed. Connect and try again.', zh: '需要网络，请连接后重试。' },
  dikeluarkan5x: {
    id: 'Demi keamanan kamu dikeluarkan. Masuk lagi dengan email & kata sandi.',
    en: 'For your safety you have been logged out. Log in again with email and password.',
    zh: '为了安全，你已被登出。请使用邮箱和密码重新登录。',
  },
  email: { id: 'Email atau username', en: 'Email or username', zh: '邮箱或用户名' },
  sandi: { id: 'Sandi', en: 'Password', zh: '密码' },
  lupaSandi: { id: 'Lupa sandi?', en: 'Forgot password?', zh: '忘记密码？' },
  atau: { id: 'atau', en: 'or', zh: '或' },
  masukGoogle: { id: 'Masuk dengan Google', en: 'Continue with Google', zh: '使用 Google 登录' },
  belumPunya: { id: 'Belum punya akun?', en: "Don't have an account?", zh: '还没有账户？' },
  daftar: { id: 'Daftar', en: 'Sign up', zh: '注册' },
  judulMasuk: { id: 'Selamat datang', en: 'Welcome back', zh: '欢迎回来' },
  subMasuk: { id: 'Masuk untuk lanjut mencatat keuanganmu.', en: 'Log in to keep tracking your money.', zh: '登录以继续记录你的财务。' },
  gagalMasuk: { id: 'Gagal masuk. Periksa email dan sandi.', en: 'Login failed. Check your email and password.', zh: '登录失败，请检查邮箱和密码。' },
  catatanKaki: {
    id: 'Leosiqra adalah aplikasi pencatat keuangan pribadi, bukan bank dan bukan layanan pembayaran.',
    en: 'Leosiqra is a personal finance tracker, not a bank or a payment service.',
    zh: 'Leosiqra 是个人记账应用，不是银行，也不是支付服务。',
  },
  // Nama biometrik
  tagline: { id: 'Catatan Keuangan', en: 'Personal Finance', zh: '个人记账' },
  bukanBank1: { id: 'Leosiqra adalah aplikasi pencatat keuangan pribadi,', en: 'Leosiqra is a personal finance tracker,', zh: 'Leosiqra 是一款个人记账应用，' },
  bukanBank2: { id: 'bukan bank dan bukan layanan pembayaran.', en: 'not a bank or a payment service.', zh: '不是银行，也不是支付服务。' },
  'bio.faceid': { id: 'Face ID', en: 'Face ID', zh: '面容 ID' },
  'bio.touchid': { id: 'Touch ID', en: 'Touch ID', zh: '触控 ID' },
  'bio.wajah': { id: 'wajah', en: 'face unlock', zh: '人脸识别' },
  'bio.jari': { id: 'sidik jari', en: 'fingerprint', zh: '指纹' },
  'bio.keduanya': { id: 'sidik jari atau wajah', en: 'fingerprint or face', zh: '指纹或人脸' },
} as const;

export type KunciKamus = keyof typeof KAMUS;
/** Terjemahan; `{x}` diganti dari `isi`. */
export const t = (b: Bahasa, k: KunciKamus, isi?: Record<string, string | number>) => {
  let s: string = KAMUS[k][b];
  if (isi) for (const [x, v] of Object.entries(isi)) s = s.replace(`{${x}}`, String(v));
  return s;
};
