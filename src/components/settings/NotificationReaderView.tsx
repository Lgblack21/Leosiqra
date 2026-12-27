'use client';

import { useEffect, useState } from 'react';
import {
  BellRing,
  MessageSquareText,
  Mail,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ClipboardPaste,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { useTeks } from '@/lib/bahasa/teks';
import { NotifBankPanel } from '@/components/settings/NotifBankPanel';
import { EmailMasukPanel } from '@/components/settings/EmailMasukPanel';
import { useNotifBank } from '@/lib/notifBank';

// Panel Pengaturan → Pembaca Notifikasi. Di aplikasi Android yang mendukung, NotifBankPanel
// membaca notifikasinya langsung. Selain itu Leosiqra berjalan di browser/PWA dan tidak bisa membaca notifikasi aplikasi lain sendiri. Yang membaca adalah app
// Pintasan iPhone (Automasi › Aplikasi › "Saat menerima notifikasi", juga
// Automasi › Pesan untuk SMS), lalu membuka Input Cepat `?teks=`. Ditambah
// email bank lewat Kotak Masuk (Gmail) dan tempel teks notifikasi. User tetap
// cek & simpan sendiri — tidak ada yang tercatat otomatis tanpa dilihat.

type Platform = 'ios' | 'android' | 'desktop';

const detect = (): Platform => {
  const ua = navigator.userAgent;
  // iPadOS 13+ mengaku "Macintosh" — bedakan lewat layar sentuh.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
};

type AksesGmail = { reason: string | null; price: number; days: number };

const SAMPLE = 'BCA: Transaksi debit Rp 45.000 di KOPI KENANGAN 28/10 12:30';

export function NotificationReaderView({
  openShortcut,
  openHref,
}: {
  openShortcut: (recipe: string) => void;
  openHref: (href: string) => void;
}) {
  const { tr } = useTeks();
  const [platform, setPlatform] = useState<Platform>('desktop');
  const [text, setText] = useState('');
  useEffect(() => setPlatform(detect()), []);
  const langsung = Boolean(useNotifBank().status);
  // Harga dari server (APP_ACTIVATION), jadi tulisannya selalu sama dengan yang dipotong.
  const [gmail, setGmail] = useState<AksesGmail | null>(null);
  useEffect(() => {
    let alive = true;
    cloudflareApi<{ access?: { gmail?: AksesGmail } }>('/api/member/apps')
      .then((r) => alive && setGmail(r.access?.gmail ?? null))
      .catch(() => undefined); // tanpa harga pun biayanya tampil lagi di layar Gmail
    return () => {
      alive = false;
    };
  }, []);
  const biayaGmail = !gmail
    ? tr('Memakai LSQ, gratis di paket PRO dan MAX. Biayanya tampil lagi sebelum kamu mengaktifkan.')
    : gmail.reason === 'pro'
      ? tr('Gratis dengan paketmu.')
      : gmail.reason === 'beta'
        ? tr('Gratis')
        : tr('{a} LSQ untuk {n} hari, gratis di paket PRO dan MAX. Tidak dipotong otomatis.', {
            a: gmail.price.toLocaleString('id-ID'),
            n: gmail.days,
          });

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim()) setText(t.trim().slice(0, 500));
    } catch {
      // Izin clipboard ditolak — user masih bisa tempel manual di kolom.
    }
  };
  const tryText = text.trim();

  const ways = [
    {
      id: 'notif',
      icon: BellRing,
      tint: 'bg-amber-500',
      title: tr('Notifikasi aplikasi bank'),
      status: platform === 'android' ? tr('Khusus iPhone') : tr('Otomatis di iPhone'),
      ok: platform !== 'android',
      biaya: '',
      desc: tr(
        'Automasi Pintasan › Aplikasi: tiap notifikasi dari aplikasi bank/e-wallet, Leosiqra terbuka dengan isiannya.',
      ),
      cta: tr('Pasang di Shortcut iPhone'),
      onClick: () => openShortcut('notif'),
    },
    {
      id: 'sms',
      icon: MessageSquareText,
      tint: 'bg-emerald-500',
      title: tr('SMS bank'),
      status: platform === 'android' ? tr('Khusus iPhone') : tr('Otomatis di iPhone'),
      ok: platform !== 'android',
      biaya: '',
      desc: tr('Automasi Pintasan › Pesan: tiap SMS dari bank, Leosiqra terbuka dengan isian dari pesannya.'),
      cta: tr('Pasang di Shortcut iPhone'),
      onClick: () => openShortcut('sms'),
    },
    {
      id: 'email',
      icon: Mail,
      tint: 'bg-rose-500',
      title: tr('Sambungkan Gmail langsung'),
      status: tr('Semua perangkat'),
      ok: true,
      biaya: biayaGmail,
      desc: tr(
        'Hubungkan Gmail yang terdaftar di bankmu. Email transaksinya masuk ke Kotak Masuk, dibaca AI, tinggal kamu setujui.',
      ),
      cta: tr('Hubungkan Gmail'),
      onClick: () => openHref('/aplikasi'),
    },
  ];

  // iPhone: email lebih dulu (tidak perlu merakit Pintasan). Android: Pintasan iPhone tidak berlaku.
  const jalur =
    platform === 'android' || langsung
      ? ways.filter((w) => w.id === 'email')
      : [...ways].sort((a, b) => Number(b.id === 'email') - Number(a.id === 'email'));

  return (
    <div className="space-y-5">
      <div className="rounded-[24px] bg-gradient-to-br from-amber-50 via-white to-indigo-50 p-4 ring-1 ring-amber-100">
        <div className="flex items-center gap-2 fs-13 font-semibold text-amber-700">
          <BellRing size={15} /> {tr('Cara kerjanya')}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            { icon: BellRing, label: tr('Notifikasi bank masuk') },
            { icon: Sparkles, label: tr('Leosiqra membaca nominal & tujuan') },
            { icon: CheckCircle2, label: tr('Kamu cek, lalu Simpan') },
          ].map((s, i) => (
            <div key={i} className="relative flex flex-col items-center gap-1.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-100">
                <s.icon size={20} />
              </span>
              <span className="fs-12 leading-tight text-slate-600">{s.label}</span>
              {i < 2 && <ArrowRight size={14} className="absolute -right-2 top-3.5 text-slate-300" />}
            </div>
          ))}
        </div>
      </div>

      <div className="px-1">
        <p className="fs-15 font-bold text-slate-900">{tr('Pilih sumbernya')}</p>
        <p className="fs-13 text-slate-500">
          {tr('Boleh salah satu, boleh dua-duanya. Transaksi yang sama dari dua sumber akan ditandai.')}
        </p>
      </div>

      <NotifBankPanel />

      {!langsung && (
        <div className="flex gap-3 rounded-[22px] bg-white p-4 ring-1 ring-slate-200">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white">
            <BellRing size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="fs-15 font-bold text-slate-900">{tr('Baca langsung dari HP')}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 fs-11 font-semibold text-slate-600">
                {tr('Khusus Android')}
              </span>
            </div>
            <p className="mt-0.5 fs-13 leading-snug text-slate-500">
              {platform === 'ios'
                ? tr('iPhone tidak mengizinkan aplikasi membaca notifikasi aplikasi lain. Pakai email bank di bawah.')
                : tr('Butuh aplikasi Leosiqra Android versi 1.2.0 ke atas, tidak bisa dari browser.')}
            </p>
            {platform === 'android' && (
              <button
                type="button"
                onClick={() => openHref('/install')}
                className="mt-2 inline-flex items-center gap-1 fs-13 font-semibold text-indigo-600 hover:underline"
              >
                {tr('Lihat cara memasang')} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      <EmailMasukPanel />

      <div className="space-y-3">
        <p className="px-1 fs-14 text-slate-500">{tr('Cara lain')}</p>
        {jalur.map((w) => (
          <div key={w.id} className="flex gap-3 rounded-[22px] bg-white p-4 ring-1 ring-slate-200">
            <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white', w.tint)}>
              <w.icon size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="fs-15 font-bold text-slate-900">{w.title}</span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 fs-11 font-semibold',
                    w.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500',
                  )}
                >
                  {w.status}
                </span>
              </div>
              <p className="mt-0.5 fs-13 leading-snug text-slate-500">{w.desc}</p>
              {w.biaya && <p className="mt-1 fs-13 font-semibold text-slate-700">{w.biaya}</p>}
              <button
                type="button"
                onClick={w.onClick}
                className="mt-2 inline-flex items-center gap-1 fs-13 font-semibold text-indigo-600 hover:underline"
              >
                {w.cta} <ArrowRight size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-[22px] bg-slate-50 p-4 ring-1 ring-slate-200">
        <p className="fs-15 font-bold text-slate-900">{tr('Tempel teks notifikasi')}</p>
        <p className="mt-0.5 fs-13 leading-snug text-slate-500">
          {tr(
            'Belum pasang otomasi, atau pakai Android? Salin teks notifikasinya, tempel di sini, lalu Leosiqra mengisi formnya.',
          )}
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 500))}
          rows={3}
          placeholder={SAMPLE}
          aria-label={tr('Teks notifikasi')}
          className="mt-3 w-full resize-none rounded-2xl bg-white p-3 fs-14 text-slate-800 ring-1 ring-slate-200 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-300"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void paste()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 fs-13 font-semibold text-slate-700 ring-1 ring-slate-200"
          >
            <ClipboardPaste size={14} /> {tr('Tempel')}
          </button>
          {!tryText && (
            <button
              type="button"
              onClick={() => setText(SAMPLE)}
              className="rounded-full px-3 py-2 fs-13 font-medium text-slate-500 hover:text-slate-700"
            >
              {tr('Pakai contoh')}
            </button>
          )}
          <button
            type="button"
            disabled={!tryText}
            onClick={() => openHref(`/input-cepat?teks=${encodeURIComponent(tryText)}`)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 fs-13 font-semibold text-white disabled:opacity-40"
          >
            {tr('Baca & isi form')} <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="flex gap-2.5 px-1 fs-12 leading-relaxed text-slate-500">
        <Info size={15} className="mt-0.5 shrink-0 text-slate-400" />
        <p>
          {langsung || platform === 'android' ? null : (
            <>
              {tr(
                'Notifikasi & SMS dibaca oleh app Pintasan di iPhone-mu, lalu Leosiqra terbuka dengan isiannya. Pastikan sudah login Leosiqra di Safari.',
              )}
            </>
          )}{' '}
          {tr('Tidak ada yang tersimpan tanpa kamu cek dulu.')}
        </p>
      </div>
    </div>
  );
}
