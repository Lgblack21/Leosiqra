'use client';

import { useEffect, useState } from 'react';
import { BellRing, Check, ChevronDown, Loader2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { auth } from '@/lib/cf-client';
import { KartuSumber } from '@/components/settings/KartuSumber';
import { PeringatanSumber } from '@/components/settings/PeringatanSumber';
import { useFeedback } from '@/components/ui/Feedback';
import { useTeks } from '@/lib/bahasa/teks';
import { useTeksPrivasi } from '@/lib/legal/teksPrivasi';
import { NotifBank, daftarAplikasiBoleh, useNotifBank, type AplikasiHp } from '@/lib/notifBank';

export function NotifBankPanel() {
  const { tr, tgl } = useTeks();
  const { toast } = useFeedback();
  const { status, paket, muat } = useNotifBank();
  const [aplikasi, setAplikasi] = useState<AplikasiHp[] | null>(null);
  const [cari, setCari] = useState('');
  const [semua, setSemua] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [lewat, setLewat] = useState(false);
  const [bantuan, setBantuan] = useState(false);
  const tp = useTeksPrivasi();
  const diizinkan = Boolean(status?.diizinkan);
  const aktif = diizinkan && paket.length > 0;

  useEffect(() => {
    if (!diizinkan) return;
    void daftarAplikasiBoleh()
      .then(setAplikasi)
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
    <KartuSumber
      icon={BellRing}
      warna="bg-amber-500"
      judul={tr('Baca langsung dari HP ini')}
      lencana={
        <>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 fs-11 font-semibold text-slate-600">
            {tr('Khusus Android')}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 fs-11 font-semibold text-slate-600">
            {tr('Opsional')}
          </span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 fs-11 font-semibold',
              aktif ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500',
            )}
          >
            {aktif ? tr('Aktif') : tr('Belum aktif')}
          </span>
        </>
      }
      penjelasan={tr(
        'Ada transaksi di bank atau e-wallet pilihanmu, Leosiqra memberi notifikasi. Kamu buka, lalu simpan atau tolak.',
      )}
      ringkas={aktif ? tr('Dibaca di HP ini · {n} aplikasi dipilih', { n: paket.length }) : null}
      awalBuka={!aktif}
    >
      <PeringatanSumber
        aman={[tp('nrSms'), tp('nrOtp')]}
        peringatan={tp('nrAwas')}
      />
      {!lewat && (
        <div className="space-y-2.5 rounded-2xl bg-slate-50 p-4 fs-13 leading-relaxed text-slate-700">
          <p>{tp('nr1')}</p>
          <p>{tp('nr2')}</p>
          <p>{tp('nr3')}</p>
          <p className="border-t border-slate-200 pt-2.5 text-slate-600">{tp('nr4')}</p>
        </div>
      )}
      {!diizinkan && paket.length > 0 && (
        <div role="status" className="space-y-2 rounded-2xl bg-amber-50 p-3 fs-13 leading-relaxed text-amber-900 ring-1 ring-amber-200">
          <p>{tp('nrDicabut')}</p>
          <button
            type="button"
            disabled={menyimpan}
            onClick={() => void jalankan(() => NotifBank.matikan())}
            className="min-h-9 rounded-full bg-white px-3.5 font-semibold text-slate-800 ring-1 ring-amber-200 disabled:opacity-60"
          >
            {tp('nrHapusPilihan')}
          </button>
        </div>
      )}

      {!diizinkan && lewat ? (
        <p className="fs-13 leading-relaxed text-slate-600">
          {tp('nrLewat')}{' '}
          <button type="button" onClick={() => setLewat(false)} className="font-semibold text-indigo-600">
            {tp('nrUbah')}
          </button>
        </p>
      ) : !diizinkan ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              setBantuan(true);
              void NotifBank.bukaIzin().catch(() => toast.error(tr('Pengaturan Android tidak bisa dibuka.')));
            }}
            className="min-h-12 w-full rounded-full bg-slate-900 px-4 fs-14 font-bold text-white"
          >
            {tp('nrYa')}
          </button>
          <button
            type="button"
            onClick={() => setLewat(true)}
            className="min-h-12 w-full rounded-full px-4 fs-14 font-bold text-slate-700 ring-1 ring-slate-300"
          >
            {tp('nrTidak')}
          </button>
          <a
            href="/privacy#pembaca-notifikasi"
            target="_blank"
            rel="noopener"
            className="flex min-h-11 items-center justify-center fs-14 font-semibold text-indigo-600"
          >
            {tp('nrPelajari')}
          </a>
          <p className="px-1 fs-12 leading-relaxed text-slate-500">
            {tr('Di layar izin Android cukup centang Notifikasi dan Senyap. Real-time dan Percakapan tidak perlu.')}
          </p>
          <div className="rounded-2xl ring-1 ring-slate-200">
            <button
              type="button"
              aria-expanded={bantuan}
              onClick={() => setBantuan(!bantuan)}
              className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-2.5 text-left fs-13 font-semibold text-slate-800"
            >
              {tr('Muncul tulisan “Setelan terbatas”?')}
              <ChevronDown size={16} className={cn('shrink-0 text-slate-400', bantuan && 'rotate-180')} />
            </button>
            {bantuan && (
              <div className="space-y-3 px-4 pb-4 fs-13 leading-relaxed text-slate-600">
                <p>{tr('Android menahan izin ini untuk aplikasi yang dipasang dari luar Play Store. Bukanya sekali saja:')}</p>
                <ol className="list-decimal space-y-1.5 pl-5">
                  <li>{tr('Di tulisan “Setelan terbatas”, ketuk Oke, lalu kembali ke sini.')}</li>
                  <li>{tr('Ketuk tombol Buka Info aplikasi di bawah.')}</li>
                  <li>{tr('Ketuk titik tiga di kanan atas, pilih “Izinkan setelan terbatas”, lalu masukkan PIN atau sidik jari.')}</li>
                  <li>{tr('Kembali ke sini dan ketuk Aktifkan Notification Reader lagi.')}</li>
                </ol>
                <p>{tr('Titik tiganya tidak ada? Coba nyalakan izinnya dulu sampai tulisan “Setelan terbatas” muncul, baru buka Info aplikasi.')}</p>
                <button
                  type="button"
                  onClick={() => void NotifBank.bukaInfoAplikasi().catch(() => toast.error(tr('Pengaturan Android tidak bisa dibuka.')))}
                  className="min-h-11 w-full rounded-full bg-slate-100 px-4 font-semibold text-slate-800"
                >
                  {tr('Buka Info aplikasi')}
                </button>
              </div>
            )}
          </div>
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
    </KartuSumber>
  );
}
