'use client';

import { useState } from 'react';
import { Mic, ScanLine, MessageSquareText, BellRing, Copy, Check, ChevronDown, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFeedback } from '@/components/ui/Feedback';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Panel Pengaturan → Shortcut iPhone. Leosiqra berjalan di browser/PWA, jadi
// Shortcuts cukup MEMBUKA Input Cepat lewat tautan (sesi login ikut dari
// Safari) — tanpa token. Semua jalur hanya mengisi form; user tetap mengecek
// lalu menyimpan sendiri.

const base = () => (typeof window !== 'undefined' ? window.location.origin : 'https://www.leosiqra.com');

type Item = {
  id: string;
  icon: React.ElementType;
  tint: string;
  title: Teks;
  desc: Teks;
  steps: Teks[];
  url: (o: string) => string;
  urlLabel: Teks;
};

const ITEMS: Item[] = [
  {
    id: 'suara',
    icon: Mic,
    tint: 'bg-rose-50 text-rose-600',
    title: 'Catat dengan suara',
    desc: 'Lewat Siri, Ketuk Bagian Belakang, atau Action Button — langsung mendengarkan.',
    steps: [
      'Buka app Pintasan → ketuk + → Tambah Tindakan → "Buka URL".',
      'Tempel tautan di bawah, beri nama "Catat Leosiqra", lalu Selesai.',
      'Pasang di Pengaturan › Aksesibilitas › Sentuh › Ketuk Bagian Belakang, atau di Action Button. Bisa juga: "Hai Siri, Catat Leosiqra".',
    ],
    url: (o) => `${o}/input-cepat?mulai=suara`,
    urlLabel: 'Tautan suara',
  },
  {
    id: 'layar',
    icon: ScanLine,
    tint: 'bg-violet-50 text-violet-600',
    title: 'Baca tangkapan layar',
    desc: 'Di layar bukti transfer/pembayaran mana pun: jepret, lalu AI membaca nominal & tujuannya.',
    steps: [
      'Pintasan baru → tindakan "Ambil Jepretan Layar", lalu "Salin ke Papan Klip".',
      'Tambahkan "Buka URL" dengan tautan di bawah, lalu Selesai.',
      'Pasang di Ketuk Bagian Belakang › Ketuk Tiga Kali. Di Leosiqra ketuk "Tempel tangkapan layar".',
    ],
    url: (o) => `${o}/input-cepat?mulai=tempel`,
    urlLabel: 'Tautan tangkapan layar',
  },
  {
    id: 'sms',
    icon: MessageSquareText,
    tint: 'bg-emerald-50 text-emerald-600',
    title: 'SMS bank otomatis',
    desc: 'Tiap SMS dari bank masuk, Leosiqra terbuka dengan isian dari pesannya.',
    steps: [
      'Pintasan › Automasi › + › Pesan → pilih pengirim (mis. BCA, BRI), centang "Jalankan Segera".',
      'Tindakan "Buka URL": tempel tautan di bawah, lalu taruh variabel "Isi Pesan" tepat setelah teks=.',
      'Saat SMS masuk, cek isiannya lalu ketuk Simpan.',
    ],
    url: (o) => `${o}/input-cepat?teks=`,
    urlLabel: 'Tautan SMS (+ Isi Pesan)',
  },
  {
    id: 'notif',
    icon: BellRing,
    tint: 'bg-amber-50 text-amber-600',
    title: 'Notifikasi aplikasi bank',
    desc: 'Tiap notifikasi dari aplikasi bank/e-wallet masuk, Leosiqra terbuka dengan isian dari notifikasinya.',
    steps: [
      'Pintasan › Automasi › + › Aplikasi → pilih aplikasi bank/e-wallet (bisa beberapa), centang "Saat saya menerima notifikasi", lalu "Jalankan Segera".',
      'Tindakan "Enkode URL" untuk isi notifikasi (Input Pintasan), lalu "Buka URL": tempel tautan di bawah dan taruh hasil Enkode URL tepat setelah teks=.',
      'Saat notifikasi masuk, cek isiannya lalu ketuk Simpan. Notifikasi promo ikut terbuka — tinggal tutup.',
    ],
    url: (o) => `${o}/input-cepat?teks=`,
    urlLabel: 'Tautan notifikasi (+ isi notifikasi)',
  },
];

function CopyRow({ text, label }: { text: string; label: string }) {
  const { toast } = useFeedback();
  const { tr } = useTeks();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error(tr('Gagal menyalin — tahan lama tautannya lalu Salin.'));
    }
  };
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
      <p className="fs-11 font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate fs-13 text-slate-700">{text}</code>
        <button
          type="button"
          onClick={() => void copy()}
          className={cn(
            'flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 fs-12 font-semibold',
            done ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-900 text-white',
          )}
        >
          {done ? <Check size={13} /> : <Copy size={13} />} {done ? tr('Tersalin') : tr('Salin')}
        </button>
      </div>
    </div>
  );
}

export function ShortcutsView({ initialOpen = null }: { initialOpen?: string | null }) {
  const { tr } = useTeks();
  const [open, setOpen] = useState<string | null>(initialOpen);
  const origin = base();
  return (
    <div className="space-y-4">
      <p className="px-1 fs-14 text-slate-600">
        {tr(
          'Catat tanpa membuka menu: pasang sekali di app Pintasan iPhone. Tanpa token — memakai login Leosiqra di Safari. Hasilnya selalu kamu cek dulu sebelum tersimpan.',
        )}
      </p>
      <div className="space-y-3">
        {ITEMS.map((it) => {
          const on = open === it.id;
          const url = it.url(origin);
          return (
            <div
              key={it.id}
              className={cn(
                'overflow-hidden rounded-[22px] transition',
                on ? 'bg-slate-50 ring-2 ring-indigo-200' : 'bg-white ring-1 ring-slate-200',
              )}
            >
              <button
                type="button"
                onClick={() => setOpen(on ? null : it.id)}
                aria-expanded={on}
                className="flex w-full items-center gap-3 p-4 text-left"
              >
                <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', it.tint)}>
                  <it.icon size={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block fs-15 font-bold text-slate-900">{tr(it.title)}</span>
                  <span className="block fs-13 leading-snug text-slate-500">{tr(it.desc)}</span>
                </span>
                <ChevronDown
                  size={18}
                  className={cn('shrink-0 text-slate-400 transition-transform', on && 'rotate-180')}
                />
              </button>
              {on && (
                <div className="space-y-3 px-4 pb-4">
                  <ol className="space-y-2.5">
                    {it.steps.map((s, i) => (
                      <li key={i} className="flex gap-3 fs-14 leading-snug text-slate-700">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 fs-12 font-bold text-white">
                          {i + 1}
                        </span>
                        <span className="pt-0.5">{tr(s)}</span>
                      </li>
                    ))}
                  </ol>
                  <CopyRow text={url} label={tr(it.urlLabel)} />
                  {it.id !== 'sms' && it.id !== 'notif' && (
                    <a
                      href={url}
                      className="inline-flex items-center gap-1.5 px-1 fs-13 font-semibold text-indigo-600 hover:underline"
                    >
                      {tr('Coba sekarang')} <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="px-1 fs-12 leading-relaxed text-slate-500">
        {tr(
          'Pastikan sudah login Leosiqra di Safari (atau aplikasi Leosiqra terpasang). Di Android, pakai widget Input Cepat di layar utama.',
        )}
      </p>
    </div>
  );
}
