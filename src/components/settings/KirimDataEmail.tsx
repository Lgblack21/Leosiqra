'use client';

import { useState } from 'react';
import { Loader2, MailCheck, Send } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';
import { PRESET_RENTANG, type Rentang } from '@/lib/rentangEkspor';

// Tombol kirim data transaksi (CSV) ke email akun, lewat POST /api/member/email-data.
// Server selalu mengirim ke email akun yang sedang masuk, jadi tidak ada isian alamat.
export function KirimDataEmail({
  rentang: [from, to],
  disabled = false,
  className,
}: {
  rentang: Rentang;
  disabled?: boolean;
  className: string;
}) {
  const { tr, trBebas } = useTeks();
  const [mengirim, setMengirim] = useState(false);
  const [terkirim, setTerkirim] = useState<{ email: string; jumlah: number } | null>(null);
  const [galat, setGalat] = useState('');

  const kirim = async () => {
    setGalat('');
    setTerkirim(null);
    setMengirim(true);
    try {
      setTerkirim(
        await cloudflareApi<{ email: string; jumlah: number }>('/api/member/email-data', {
          method: 'POST',
          json: { from, to },
        }),
      );
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Email gagal dikirim. Coba lagi sebentar lagi.');
    } finally {
      setMengirim(false);
    }
  };

  return (
    <div className="space-y-2">
      <button type="button" onClick={kirim} disabled={disabled || mengirim} className={className}>
        {mengirim ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        {mengirim ? tr('Mengirim…') : tr('Kirim ke emailku')}
      </button>
      <div aria-live="polite">
        {terkirim ? (
          <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-50 p-3 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
            <MailCheck size={16} className="mt-0.5 shrink-0" />
            <div className="min-w-0 space-y-1 fs-13 leading-snug">
              <p className="break-words font-bold">
                {tr('{a} transaksi dikirim ke {b}', { a: terkirim.jumlah, b: terkirim.email })}
              </p>
              <p>
                {tr(
                  'Belum masuk dalam beberapa menit? Cek folder Spam atau Promosi, cari pengirim no-reply@leosiqra.com, lalu tandai "Bukan spam".',
                )}
              </p>
            </div>
          </div>
        ) : galat ? (
          <p className="fs-13 font-semibold text-rose-600 dark:text-rose-400">{trBebas(galat)}</p>
        ) : (
          <p className="fs-12 leading-relaxed text-slate-500 dark:text-slate-400">
            {tr('Dikirim ke email akunmu, maksimal 2 kali sehari. Kalau tidak kelihatan, cek folder spam.')}
          </p>
        )}
      </div>
    </div>
  );
}

// Pengaturan → Profil & akun → Kirim data ke email (web & tablet).
export function KirimDataView({ email }: { email: string }) {
  const { tr } = useTeks();
  const [pilih, setPilih] = useState(PRESET_RENTANG[0]);
  return (
    <div className="space-y-4 rounded-[22px] bg-white p-4 ring-1 ring-slate-200">
      <div>
        <p className="fs-15 font-semibold text-slate-900">{tr('File transaksi yang bisa dibuka di Excel')}</p>
        {email && <p className="break-all fs-13 text-slate-500">{email}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESET_RENTANG.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={pilih.id === p.id}
            onClick={() => setPilih(p)}
            className={cn(
              'rounded-full px-3.5 py-1.5 fs-13 font-semibold ring-1',
              pilih.id === p.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200',
            )}
          >
            {tr(p.label)}
          </button>
        ))}
      </div>
      <KirimDataEmail
        key={pilih.id}
        rentang={pilih.range()}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3 fs-15 font-bold text-white disabled:opacity-40"
      />
    </div>
  );
}
