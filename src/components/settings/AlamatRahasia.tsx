'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Loader2, LockKeyhole } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { ChangePasswordModal } from '@/components/modals/ChangePasswordModal';
import { useFeedback } from '@/components/ui/Feedback';
import { useTeks } from '@/lib/bahasa/teks';

// Alamat catat-…@leosiqra.com selalu disembunyikan. Menyalinnya butuh kata sandi akun, dicek server.
// Sesudah benar, alamatnya hanya dipegang di memori selama LAMA_BUKA_MS dan tetap tidak ditampilkan.
const LAMA_BUKA_MS = 60_000;

export function AlamatRahasia({ tersembunyi }: { tersembunyi: string }) {
  const { tr, trBebas } = useTeks();
  const { toast } = useFeedback();
  const [alamat, setAlamat] = useState('');
  const [tanya, setTanya] = useState(false);
  const [sandi, setSandi] = useState('');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [disalin, setDisalin] = useState(false);
  const [buatSandi, setBuatSandi] = useState(false);

  useEffect(() => {
    if (!alamat) return;
    const t = window.setTimeout(() => {
      setAlamat('');
      setDisalin(false);
    }, LAMA_BUKA_MS);
    return () => window.clearTimeout(t);
  }, [alamat]);

  const salin = async (teks: string) => {
    try {
      await navigator.clipboard.writeText(teks);
      setDisalin(true);
      return true;
    } catch {
      return false;
    }
  };
  const buka = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandi || sibuk) return;
    setSibuk(true);
    setGalat('');
    try {
      const r = await cloudflareApi<{ alamat: string | null }>('/api/member/inbox/email/alamat', {
        method: 'POST',
        json: { password: sandi },
      });
      if (!r.alamat) throw new Error('Gagal memuat.');
      setAlamat(r.alamat);
      setTanya(false);
      // Sebagian browser melarang menyalin sesudah menunggu server: tombol Salin tetap ada untuk ketukan kedua.
      await salin(r.alamat);
    } catch (err) {
      if ((err as { code?: string }).code === 'butuh_sandi') setBuatSandi(true);
      else setGalat(err instanceof Error ? err.message : 'Gagal memuat.');
    } finally {
      setSandi('');
      setSibuk(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 rounded-2xl bg-slate-50 py-2 pl-3 pr-2 ring-1 ring-slate-200">
        <span className="min-w-0 flex-1 break-all fs-14 font-semibold text-slate-900">{tersembunyi}</span>
        <button
          type="button"
          onClick={async () => {
            if (!alamat) setTanya(true);
            else if (!(await salin(alamat))) toast.error(tr('Gagal menyalin.'));
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2 fs-13 font-semibold text-white"
        >
          {disalin ? <Check size={14} /> : alamat ? <Copy size={14} /> : <LockKeyhole size={14} />}
          {disalin ? tr('Tersalin') : tr('Salin')}
        </button>
      </div>
      {tanya && (
        <form onSubmit={buka} className="space-y-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <label className="block space-y-1.5">
            <span className="fs-13 text-slate-600">
              {tr('Masukkan kata sandi Leosiqra untuk menyalin alamat ini.')}
            </span>
            <input
              type="password"
              autoFocus
              autoComplete="current-password"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              className="w-full rounded-xl bg-white px-3 py-2.5 fs-14 text-slate-800 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </label>
          {galat && (
            <p role="alert" className="fs-13 text-rose-600">
              {trBebas(galat)}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setTanya(false);
                setSandi('');
                setGalat('');
              }}
              className="flex-1 rounded-full bg-white py-2.5 fs-13 font-semibold text-slate-700 ring-1 ring-slate-200"
            >
              {tr('Batal')}
            </button>
            <button
              type="submit"
              disabled={!sandi || sibuk}
              className="inline-flex flex-1 items-center justify-center rounded-full bg-slate-900 py-2.5 fs-13 font-bold text-white disabled:opacity-50"
            >
              {sibuk ? <Loader2 size={15} className="animate-spin" /> : tr('Salin alamat')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setBuatSandi(true)}
            className="fs-13 font-semibold text-indigo-600 hover:underline"
          >
            {tr('Masuk dengan Google dan belum punya kata sandi? Buat dulu')}
          </button>
        </form>
      )}
      <ChangePasswordModal isOpen={buatSandi} onClose={() => setBuatSandi(false)} hasPassword={false} />
    </div>
  );
}
