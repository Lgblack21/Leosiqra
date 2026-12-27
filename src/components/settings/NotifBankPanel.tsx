'use client';

import { useEffect, useState } from 'react';
import { BellRing, Check, ChevronDown, Loader2, Search, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { auth } from '@/lib/cf-client';
import { useFeedback } from '@/components/ui/Feedback';
import { useTeks } from '@/lib/bahasa/teks';
import { NotifBank, useNotifBank, type AplikasiHp } from '@/lib/notifBank';

// Pembaca Notifikasi langsung di HP (aplikasi Android). Urutannya sengaja: penjelasan
// data dulu, baru tombol izin Android, baru pilih aplikasi. Hanya aplikasi yang dipilih
// di sini yang isinya dibaca.
export function NotifBankPanel() {
  const { tr, tgl } = useTeks();
  const { toast } = useFeedback();
  const { status, paket, muat } = useNotifBank();
  const [aplikasi, setAplikasi] = useState<AplikasiHp[] | null>(null);
  const [cari, setCari] = useState('');
  const [semua, setSemua] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const diizinkan = Boolean(status?.diizinkan);

  useEffect(() => {
    if (!diizinkan) return;
    void NotifBank.daftarAplikasi()
      .then((r) => setAplikasi(r.aplikasi))
      .catch(() => setAplikasi([]));
  }, [diizinkan, status]);

  if (!status) return null;

  const jalankan = async (fn: () => Promise<void>) => {
    setMenyimpan(true);
    try {
      await fn();
    } catch {
      toast.error(tr('Gagal menyimpan.'));
    } finally {
      await muat();
      setMenyimpan(false);
    }
  };
  const ubah = (p: string) => {
    const pemilik = auth.currentUser?.uid;
    if (!pemilik) return;
    void jalankan(() =>
      NotifBank.atur({ pemilik, paket: paket.includes(p) ? paket.filter((x) => x !== p) : [...paket, p] }),
    );
  };

  const q = cari.trim().toLowerCase();
  const urut = (aplikasi ?? []).toSorted((a, b) => a.nama.localeCompare(b.nama));
  const tampil = urut.filter((a) =>
    q ? a.nama.toLowerCase().includes(q) : semua || a.keuangan || paket.includes(a.paket),
  );

  return (
    <div className="space-y-4 rounded-[24px] bg-white p-4 ring-1 ring-slate-200">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white">
          <BellRing size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="fs-15 font-bold text-slate-900">{tr('Baca langsung dari HP ini')}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 fs-11 font-semibold text-slate-600">
              {tr('Khusus Android')}
            </span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 fs-11 font-semibold',
                diizinkan && paket.length ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500',
              )}
            >
              {diizinkan && paket.length ? tr('Aktif') : tr('Belum aktif')}
            </span>
          </div>
          <p className="mt-0.5 fs-13 leading-snug text-slate-500">
            {tr(
              'Ada transaksi di bank atau e-wallet pilihanmu, Leosiqra memberi notifikasi. Kamu buka, lalu simpan atau tolak.',
            )}
          </p>
        </div>
      </div>

      <div className="flex gap-2.5 rounded-2xl bg-slate-50 p-3 fs-13 leading-relaxed text-slate-600">
        <ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-600" />
        <p>
          {tr(
            'Leosiqra membaca notifikasi dari aplikasi bank dan e-wallet yang kamu pilih untuk menyiapkan catatan transaksi, juga saat Leosiqra sedang ditutup. Izin Android ini membuka semua notifikasi, tapi isi dari aplikasi lain tidak dibaca. Teksnya dibaca di HP dan tidak dikirim. Yang masuk ke akunmu cuma nominal, jenis, nama toko atau penerima, nama aplikasi, dan waktunya. Daftar aplikasi di HP hanya ditampilkan supaya kamu bisa memilih. Notifikasi berisi OTP atau kode langsung dilewati.',
          )}
        </p>
      </div>

      {!diizinkan ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() =>
              void NotifBank.bukaIzin().catch(() => toast.error(tr('Pengaturan Android tidak bisa dibuka.')))
            }
            className="w-full rounded-full bg-slate-900 py-3 fs-14 font-bold text-white"
          >
            {tr('Setuju & buka izin Android')}
          </button>
          <p className="px-1 fs-12 leading-relaxed text-slate-500">
            {tr('Tidak setuju? Lewati saja. Leosiqra tetap bisa dipakai seperti biasa.')}{' '}
            <a href="/privacy" target="_blank" rel="noopener" className="font-semibold text-indigo-600">
              {tr('Kebijakan Privasi')}
            </a>
          </p>
          <p className="px-1 fs-12 leading-relaxed text-slate-500">
            {tr(
              'Tombol izinnya abu-abu? Buka Info aplikasi, ketuk titik tiga di kanan atas, pilih “Izinkan setelan yang dibatasi”, lalu ulangi.',
            )}{' '}
            <button
              type="button"
              onClick={() => void NotifBank.bukaInfoAplikasi().catch(() => undefined)}
              className="font-semibold text-indigo-600"
            >
              {tr('Buka Info aplikasi')}
            </button>
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="fs-14 font-semibold text-slate-900">{tr('Pilih bank & e-wallet')}</p>
          {!status.bolehMemberiTahu && (
            <p className="rounded-2xl bg-amber-50 px-3 py-2 fs-13 text-amber-800">
              {tr('Notifikasi Leosiqra masih mati, jadi kamu tidak akan diberi tahu. Nyalakan di Info aplikasi.')}
            </p>
          )}
          {(semua || q) && (
            <label className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200">
              <Search size={15} className="text-slate-400" />
              <input
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder={tr('Cari aplikasi')}
                className="min-w-0 flex-1 bg-transparent fs-14 text-slate-800 outline-none placeholder:text-slate-400"
              />
            </label>
          )}
          {!aplikasi ? (
            <Loader2 size={18} className="mx-auto animate-spin text-slate-400" />
          ) : tampil.length === 0 ? (
            <p className="py-2 fs-13 text-slate-500">{tr('Tidak ada aplikasi yang cocok di HP ini.')}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {tampil.map((a) => {
                const pilih = paket.includes(a.paket);
                return (
                  <li key={a.paket}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={pilih}
                      disabled={menyimpan}
                      onClick={() => ubah(a.paket)}
                      className="flex w-full items-center gap-3 py-3 text-left disabled:opacity-60"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate fs-14 font-semibold text-slate-900">{a.nama}</span>
                        {pilih && (
                          <span className="block fs-12 text-slate-500">
                            {a.terakhir
                              ? tr('Notifikasi terakhir {t}', {
                                  t: tgl(new Date(a.terakhir), {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  }),
                                })
                              : tr('Belum ada notifikasi yang masuk')}
                          </span>
                        )}
                      </span>
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ring-1',
                          pilih ? 'bg-emerald-500 text-white ring-emerald-500' : 'bg-white ring-slate-300',
                        )}
                      >
                        {pilih && <Check size={15} />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {!semua && !q && (
            <button
              type="button"
              onClick={() => setSemua(true)}
              className="inline-flex items-center gap-1 fs-13 font-semibold text-indigo-600"
            >
              {tr('Bankku tidak ada di daftar')} <ChevronDown size={14} />
            </button>
          )}
          <p className="fs-12 leading-relaxed text-slate-500">
            {tr(
              'Bank yang tidak mengirim notifikasi, atau tidak menulis nominalnya, tidak bisa dibaca. Kalau sudah ada transaksi tapi di sini tetap kosong, hapus saja centangnya.',
            )}
          </p>
          {paket.length > 0 && (
            <button
              type="button"
              disabled={menyimpan}
              onClick={() => void jalankan(() => NotifBank.matikan())}
              className="w-full rounded-full bg-slate-100 py-2.5 fs-13 font-semibold text-slate-700 disabled:opacity-60"
            >
              {tr('Matikan & hapus antrean di HP')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
