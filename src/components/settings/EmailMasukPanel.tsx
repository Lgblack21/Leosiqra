'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Loader2, Mail, MailCheck, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { BANK_EMAIL } from '@/lib/bankEmail';
import { useFeedback } from '@/components/ui/Feedback';
import { useTeks } from '@/lib/bahasa/teks';

// Email bank diteruskan Gmail ke alamat khusus user (Worker: email-masuk.ts) → Kotak Masuk.
// Tanpa akses ke Gmail user. Gmail minta konfirmasi dulu; link konfirmasinya ditampilkan di sini.

type Status = {
  alamat: string | null;
  konfirmasi: { dari: string | null; link: string | null; kode: string | null } | null;
  terakhir: string | null;
  ai: { terpakai: number; batas: number };
};
type Aksi = 'aktifkan' | 'ganti' | 'matikan' | 'selesai';

const URL_API = '/api/member/inbox/email';
const SETELAN_GMAIL = 'https://mail.google.com/mail/u/0/#settings/fwdandpop';
// Alamat email atau domain saja: teksnya ditempel user ke filter Gmail.
const PENGIRIM = /^[^\s@"()]*@?[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

export function EmailMasukPanel() {
  const { tr, trBebas, tgl } = useTeks();
  const { toast, confirm } = useFeedback();
  const [data, setData] = useState<Status | null>(null);
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [bank, setBank] = useState<string[]>([]);
  const [lain, setLain] = useState('');
  const [disalin, setDisalin] = useState('');

  const muat = useCallback(async () => {
    try {
      setData(await cloudflareApi<Status>(URL_API));
      setGalat('');
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal memuat.');
    }
  }, []);
  useEffect(() => {
    void muat();
  }, [muat]);

  // Konfirmasi dari Gmail datang sendiri: selama belum ada email bank, statusnya dicek berkala.
  const menunggu = Boolean(data?.alamat) && !data?.terakhir;
  useEffect(() => {
    if (!menunggu) return;
    const cek = () => {
      if (document.visibilityState === 'visible') void muat();
    };
    const t = window.setInterval(cek, 15_000);
    document.addEventListener('visibilitychange', cek);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', cek);
    };
  }, [menunggu, muat]);

  const ubah = async (aksi: Aksi) => {
    setSibuk(true);
    try {
      setData(await cloudflareApi<Status>(URL_API, { method: 'POST', json: { aksi } }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menyimpan.'));
    } finally {
      setSibuk(false);
    }
  };
  const ganti = async () => {
    if (
      await confirm({
        title: tr('Ganti alamat?'),
        message: tr('Alamat lama langsung mati. Kamu perlu mengulang pengaturan di Gmail dengan alamat baru.'),
        confirmLabel: tr('Ganti alamat'),
      })
    )
      await ubah('ganti');
  };
  const matikan = async () => {
    if (
      await confirm({
        title: tr('Matikan catat dari email?'),
        message: tr('Alamatnya dihapus. Hapus juga filter penerusannya di Gmail.'),
        confirmLabel: tr('Matikan'),
        danger: true,
      })
    )
      await ubah('matikan');
  };
  const salin = async (teks: string) => {
    try {
      await navigator.clipboard.writeText(teks);
      setDisalin(teks);
      window.setTimeout(() => setDisalin(''), 2000);
    } catch {
      toast.error(tr('Gagal menyalin. Tekan lama teksnya untuk menyalin.'));
    }
  };

  const aktif = Boolean(data?.alamat);
  const tambahan = lain
    .split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => PENGIRIM.test(s));
  const filter = [...BANK_EMAIL.filter((b) => bank.includes(b.nama)).flatMap((b) => b.domain), ...tambahan].join(
    ' OR ',
  );

  const kotakSalin = (teks: string) => (
    <div className="flex items-center gap-2 rounded-2xl bg-slate-50 py-2 pl-3 pr-2 ring-1 ring-slate-200">
      <span className="min-w-0 flex-1 break-all fs-14 font-semibold text-slate-900">{teks}</span>
      <button
        type="button"
        onClick={() => void salin(teks)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2 fs-13 font-semibold text-white"
      >
        {disalin === teks ? <Check size={14} /> : <Copy size={14} />}
        {disalin === teks ? tr('Tersalin') : tr('Salin')}
      </button>
    </div>
  );
  const langkah = (n: number, judul: string, isi: React.ReactNode) => (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 fs-12 font-bold text-indigo-700">
        {n}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="fs-14 font-semibold text-slate-900">{judul}</p>
        {isi}
      </div>
    </li>
  );

  return (
    <div className="space-y-4 rounded-[24px] bg-white p-4 ring-1 ring-slate-200">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500 text-white">
          <Mail size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="fs-15 font-bold text-slate-900">{tr('Teruskan email bank')}</span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 fs-11 font-semibold',
                data?.terakhir
                  ? 'bg-emerald-50 text-emerald-700'
                  : aktif
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-slate-100 text-slate-500',
              )}
            >
              {data?.terakhir ? tr('Aktif') : aktif ? tr('Menunggu email pertama') : tr('Belum aktif')}
            </span>
          </div>
          <p className="mt-0.5 fs-13 leading-snug text-slate-500">
            {tr(
              'Gratis, untuk semua perangkat. Gmail meneruskan email bankmu ke alamat khusus, Leosiqra menyiapkan catatannya, kamu simpan atau tolak.',
            )}
          </p>
        </div>
      </div>

      {galat ? (
        <p className="rounded-2xl bg-slate-50 p-3 fs-13 text-slate-600">{trBebas(galat)}</p>
      ) : !data ? (
        <Loader2 size={18} className="mx-auto animate-spin text-slate-400" />
      ) : (
        <>
          <div className="flex gap-2.5 rounded-2xl bg-slate-50 p-3 fs-13 leading-relaxed text-slate-600">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-600" />
            <p>
              {tr(
                'Leosiqra tidak masuk ke Gmail-mu dan hanya menerima email yang diteruskan. Isi email tidak disimpan, cuma judul, pengirim, dan hasil bacanya. Kalau formatnya belum dikenal, isinya dibaca AI dengan nomor rekening disamarkan. Email berisi OTP atau kode dibuang.',
              )}
            </p>
          </div>

          {!data.alamat ? (
            <button
              type="button"
              disabled={sibuk}
              onClick={() => void ubah('aktifkan')}
              className="w-full rounded-full bg-slate-900 py-3 fs-14 font-bold text-white disabled:opacity-60"
            >
              {tr('Buat alamat email saya')}
            </button>
          ) : (
            <>
              {data.konfirmasi && (
                <div className="space-y-2 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200">
                  <p className="flex items-center gap-2 fs-14 font-bold text-amber-900">
                    <MailCheck size={17} /> {tr('Gmail minta konfirmasi')}
                  </p>
                  <p className="fs-13 leading-snug text-amber-900">
                    {data.konfirmasi.dari
                      ? tr('Permintaan dari {x}. Lanjutkan hanya kalau itu Gmail kamu sendiri.', {
                          x: data.konfirmasi.dari,
                        })
                      : tr('Lanjutkan hanya kalau kamu baru saja mengaturnya di Gmail.')}
                  </p>
                  {data.konfirmasi.kode && (
                    <p className="fs-13 text-amber-900">{tr('Kode konfirmasi: {x}', { x: data.konfirmasi.kode })}</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {data.konfirmasi.link && (
                      <a
                        href={data.konfirmasi.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-4 py-2 fs-13 font-semibold text-white"
                      >
                        {tr('Buka halaman konfirmasi Google')} <ArrowRight size={13} />
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={sibuk}
                      onClick={() => void ubah('selesai')}
                      className="rounded-full bg-white px-4 py-2 fs-13 font-semibold text-slate-700 ring-1 ring-slate-200"
                    >
                      {tr('Sudah dikonfirmasi')}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="fs-13 text-slate-500">{tr('Alamat khusus kamu (jangan dibagikan)')}</p>
                {kotakSalin(data.alamat)}
                {data.terakhir && (
                  <p className="fs-12 text-slate-500">
                    {tr('Email bank terakhir {t}', {
                      t: tgl(new Date(data.terakhir), {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                    })}
                  </p>
                )}
              </div>

              <details open={!data.terakhir} className="group">
                <summary className="cursor-pointer fs-14 font-semibold text-indigo-600">
                  {tr('Cara mengatur di Gmail (sekali saja)')}
                </summary>
                <ol className="mt-3 space-y-4">
                  {langkah(
                    1,
                    tr('Tambahkan alamat tadi di Gmail'),
                    <>
                      <p className="fs-13 leading-snug text-slate-500">
                        {tr(
                          'Di komputer: Setelan › Lihat semua setelan › Penerusan dan POP/IMAP › Tambahkan alamat penerusan. Biarkan penerusan otomatisnya nonaktif, supaya email lain tidak ikut.',
                        )}
                      </p>
                      <a
                        href={SETELAN_GMAIL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 fs-13 font-semibold text-indigo-600 hover:underline"
                      >
                        {tr('Buka setelan Gmail')} <ArrowRight size={13} />
                      </a>
                    </>,
                  )}
                  {langkah(
                    2,
                    tr('Konfirmasi'),
                    <p className="fs-13 leading-snug text-slate-500">
                      {tr(
                        'Gmail mengirim permintaan konfirmasi. Tombolnya muncul di halaman ini dalam beberapa menit.',
                      )}
                    </p>,
                  )}
                  {langkah(
                    3,
                    tr('Pilih bank & e-wallet, lalu buat filter'),
                    <>
                      <div className="flex flex-wrap gap-2">
                        {BANK_EMAIL.map(({ nama }) => {
                          const pilih = bank.includes(nama);
                          return (
                            <button
                              key={nama}
                              type="button"
                              aria-pressed={pilih}
                              onClick={() => setBank(pilih ? bank.filter((x) => x !== nama) : [...bank, nama])}
                              className={cn(
                                'rounded-full px-3 py-1.5 fs-13 font-semibold ring-1',
                                pilih
                                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-300'
                                  : 'bg-white text-slate-600 ring-slate-200',
                              )}
                            >
                              {nama}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        value={lain}
                        onChange={(e) => setLain(e.target.value.slice(0, 200))}
                        inputMode="email"
                        placeholder={tr('Bank lain: alamat pengirim emailnya')}
                        aria-label={tr('Bank lain: alamat pengirim emailnya')}
                        className="w-full rounded-2xl bg-slate-50 px-3 py-2.5 fs-14 text-slate-800 ring-1 ring-slate-200 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-300"
                      />
                      {filter && kotakSalin(filter)}
                      <p className="fs-13 leading-snug text-slate-500">
                        {tr(
                          'Di kotak pencarian Gmail, buka opsi penelusuran, tempel teks tadi di kolom Dari, klik Buat filter, centang Teruskan ke, lalu pilih alamat khususmu.',
                        )}
                      </p>
                      <p className="fs-12 leading-relaxed text-slate-500">
                        {tr(
                          'Cocokkan dulu dengan pengirim di salah satu email bankmu. Kalau berbeda, tulis alamatnya di kolom bank lain.',
                        )}
                      </p>
                    </>,
                  )}
                </ol>
              </details>

              <p className="fs-12 leading-relaxed text-slate-500">
                {tr(
                  'Google menyediakan pengaturan ini di komputer saja. Yahoo Mail gratis tidak bisa meneruskan email, harus Yahoo Mail Plus. Yang dibaca hanya transaksi rupiah.',
                )}{' '}
                {tr('AI hari ini: {a} dari {b} email. Lewat dari itu, emailnya tetap masuk dan kamu isi sendiri.', {
                  a: data.ai.terpakai,
                  b: data.ai.batas,
                })}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={sibuk}
                  onClick={() => void ganti()}
                  className="flex-1 rounded-full bg-slate-100 py-2.5 fs-13 font-semibold text-slate-700 disabled:opacity-60"
                >
                  {tr('Ganti alamat')}
                </button>
                <button
                  type="button"
                  disabled={sibuk}
                  onClick={() => void matikan()}
                  className="flex-1 rounded-full bg-slate-100 py-2.5 fs-13 font-semibold text-slate-700 disabled:opacity-60"
                >
                  {tr('Matikan')}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
