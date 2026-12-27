'use client';

import { useState } from 'react';
import { Loader2, MailCheck, Send } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { useTeks } from '@/lib/bahasa/teks';
import type { Rentang } from '@/lib/rentangEkspor';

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
