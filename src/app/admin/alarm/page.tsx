'use client';

import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, Loader2, Send } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { cn } from '@/lib/utils';

type Sumber = 'situs' | 'cloudflare' | 'github' | 'email';
type Status = {
  discord: boolean;
  cloudflareTersambung: boolean;
  status: Record<Sumber, { diterima: number | null; galat: string | null }> & { habisCloudflare?: number | null } | null;
};
type Kunci = { alamatGithub: string; kunciGithub: string; alamatEmail: string };
type Pesan = { baik: boolean; teks: string } | null;

const TOKEN_CLOUDFLARE = `https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=${encodeURIComponent('[{"key":"account_settings","type":"read"}]')}&accountId=*&zoneId=all&name=${encodeURIComponent('Alarm Leosiqra')}`;
const WEBHOOK_GITHUB = 'https://github.com/Lgblack21/Leosiqra/settings/hooks/new';
const PENERUSAN_GMAIL = 'https://mail.google.com/mail/u/0/#settings/fwdandpop';
const SARINGAN_GMAIL = 'from:(noreply@github.com OR support@github.com OR noreply@notify.cloudflare.com)';

const waktu = (ms: number) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(ms);
const tanggal = (ms: number) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(ms);
const TOMBOL = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold disabled:opacity-50';
const GELAP = `${TOMBOL} bg-slate-900 text-white hover:bg-slate-800`;
const TERANG = `${TOMBOL} border border-slate-200 bg-white text-slate-600 hover:bg-slate-50`;
const ISIAN = 'mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-400';

function Bagian({ judul, isi, aktif, keterangan, children }: { judul: string; isi: string; aktif: boolean; keterangan: string; children?: ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-lg font-black text-slate-900">{judul}</h2>
          <p className="mt-1 text-sm text-slate-500">{isi}</p>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold',
            aktif ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800',
          )}
        >
          {aktif ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
          {keterangan}
        </span>
      </div>
      {children}
    </section>
  );
}

function Salin({ label, nilai }: { label: string; nilai: string }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <div>
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <div className="mt-1 flex items-center gap-2 rounded-xl bg-slate-50 py-1 pl-4 pr-1">
        <code className="min-w-0 flex-1 break-all text-xs text-slate-700">{nilai}</code>
        <button
          type="button"
          aria-label={`Salin ${label}`}
          onClick={() =>
            navigator.clipboard.writeText(nilai).then(
              () => setTersalin(true),
              () => setTersalin(false),
            )
          }
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-white"
        >
          {tersalin ? <CheckCircle2 size={16} className="text-emerald-600" /> : <Copy size={16} />}
        </button>
      </div>
    </div>
  );
}

const Tautan = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={TERANG}>
    {children} <ExternalLink size={14} />
  </a>
);

const Langkah = ({ children }: { children: ReactNode }) => <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600">{children}</ol>;

function MasaToken({ habis }: { habis?: number | null }) {
  const [sekarang] = useState(() => Date.now());
  const hari = typeof habis === 'number' ? Math.ceil((habis - sekarang) / 86_400_000) : null;
  const aman = hari !== null && hari > 7;
  return (
    <p className={cn('rounded-xl p-3 text-sm font-semibold', aman ? 'bg-slate-50 text-slate-700' : 'bg-amber-50 text-amber-800')}>
      {typeof habis === 'number'
        ? `Token berlaku sampai ${tanggal(habis)} (${hari} hari lagi). Discord mengingatkan 7 hari dan 1 hari sebelum habis.`
        : habis === null
          ? 'Token ini permanen, tidak punya tanggal habis. Ganti dengan token baru yang TTL-nya diisi.'
          : 'Tanggal habis token belum terbaca. Dicek lagi otomatis besok.'}
    </p>
  );
}

export default function AdminAlarmPage() {
  const [data, setData] = useState<Status | null>(null);
  const [kunci, setKunci] = useState<Kunci | null>(null);
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [ganti, setGanti] = useState(false);
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [pesan, setPesan] = useState<Pesan>(null);

  const muat = useCallback(async () => {
    try {
      setData(await cloudflareApi<Status>('/api/admin/alarm', { cache: 'no-store' }));
    } catch (e) {
      setPesan({ baik: false, teks: e instanceof Error ? e.message : 'Gagal memuat status alarm.' });
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const jalankan = async (aksi: string, berhasil: string) => {
    setSibuk(aksi);
    setPesan(null);
    try {
      const hasil = await cloudflareApi<Partial<Kunci>>('/api/admin/alarm', { method: 'POST', json: { aksi, password, token: token.trim() } });
      if (aksi === 'buka') setKunci(hasil as Kunci);
      if (aksi === 'sambung-cloudflare') {
        setToken('');
        setGanti(false);
      }
      setPesan({ baik: true, teks: berhasil });
      await muat();
    } catch (e) {
      setPesan({ baik: false, teks: e instanceof Error ? e.message : 'Gagal. Coba lagi.' });
    } finally {
      setSibuk(null);
    }
  };

  const diterima = (s: Sumber) => data?.status?.[s].diterima ?? null;
  const galat = data?.status?.cloudflare.galat ?? null;
  const cloudflareAktif = Boolean(data?.cloudflareTersambung && !galat);
  const putar = (aksi: string) => sibuk === aksi && <Loader2 size={16} className="animate-spin" />;

  return (
    <div className="mx-auto max-w-[900px] space-y-6 pb-16">
      <AdminPageHeader
        title="Alarm Keamanan"
        description="Kabar ke Discord #peringatan kalau ada yang mencoba masuk paksa ke situs, Cloudflare, atau GitHub."
        action={
          <button type="button" onClick={() => jalankan('tes', 'Pesan tes terkirim. Cek #peringatan di Discord.')} disabled={sibuk !== null} className={GELAP}>
            {putar('tes') || <Send size={16} />} Kirim tes
          </button>
        }
      />

      {pesan && (
        <p role="status" className={cn('rounded-2xl p-4 text-sm font-semibold', pesan.baik ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>
          {pesan.teks}
        </p>
      )}

      {!data ? (
        <Loader2 className="animate-spin text-slate-300" />
      ) : (
        <>
          <Bagian
            judul="Situs Leosiqra"
            isi="Tebakan sandi berulang, percobaan ke akun admin, dan setiap kali akun admin masuk."
            aktif={data.discord && Boolean(data.status)}
            keterangan={data.discord && data.status ? 'Aktif' : 'Discord belum siap'}
          />

          <section className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <label className="block">
              <span className="text-sm font-bold text-slate-700">Password admin</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={ISIAN} />
              <span className="mt-1 block text-xs text-slate-500">Dipakai untuk membuka kunci dan mengubah sambungan di bawah.</span>
            </label>
            {!kunci && (
              <button type="button" onClick={() => jalankan('buka', 'Kunci sambungan terbuka di bawah.')} disabled={sibuk !== null} className={GELAP}>
                {putar('buka')} Buka kunci sambungan
              </button>
            )}
          </section>

          <Bagian
            judul="Cloudflare"
            isi="Login, token baru, dan perubahan di akun Cloudflare, juga serangan DDoS. Dicek tiap 10 menit."
            aktif={cloudflareAktif}
            keterangan={galat ? 'Bermasalah' : cloudflareAktif ? `Dicek ${waktu(diterima('cloudflare') ?? Date.now())}` : 'Belum tersambung'}
          >
            {galat && <p className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{galat}</p>}
            {cloudflareAktif && (
              <>
                <MasaToken habis={data.status?.habisCloudflare} />
                <div className="flex flex-wrap gap-2">
                  <button type="button" aria-expanded={ganti} onClick={() => setGanti(!ganti)} className={TERANG}>
                    {ganti ? 'Batal ganti' : 'Ganti token'}
                  </button>
                  <button type="button" onClick={() => jalankan('putus-cloudflare', 'Sambungan Cloudflare diputus.')} disabled={sibuk !== null} className={TERANG}>
                    {putar('putus-cloudflare')} Putuskan
                  </button>
                </div>
              </>
            )}
            {(!cloudflareAktif || ganti) && (
              <>
                <Langkah>
                  <li>Buka halaman token. Izinnya sudah terisi: Account Settings, Read. Cek izinnya cuma satu itu.</li>
                  <li>Di bagian TTL, isi End Date, misalnya satu tahun dari sekarang, supaya token tidak permanen.</li>
                  <li>Continue to summary, lalu Create Token. Salin token dan tempel di sini. Token ini hanya bisa membaca.</li>
                  {ganti && <li>Sesudah token baru tersimpan, hapus token lama di Cloudflare.</li>}
                </Langkah>
                <Tautan href={TOKEN_CLOUDFLARE}>Buat token Cloudflare</Tautan>
                <label className="block">
                  <span className="text-xs font-bold text-slate-500">Token Cloudflare</span>
                  <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} className={cn(ISIAN, 'font-mono')} />
                </label>
                <button
                  type="button"
                  onClick={() => jalankan('sambung-cloudflare', 'Cloudflare tersambung.')}
                  disabled={sibuk !== null || !token.trim()}
                  className={GELAP}
                >
                  {putar('sambung-cloudflare')} Tes dan simpan
                </button>
              </>
            )}
          </Bagian>

          <Bagian
            judul="Repo GitHub"
            isi="Kolaborator baru, kunci deploy, kunci rahasia yang bocor, dan perubahan paksa di branch utama."
            aktif={Boolean(diterima('github'))}
            keterangan={diterima('github') ? `Terakhir ${waktu(diterima('github') as number)}` : 'Belum tersambung'}
          >
            {kunci ? (
              <>
                <Langkah>
                  <li>Buka halaman webhook, lalu isi dua kotak di bawah ini.</li>
                  <li>Content type: pilih application/json.</li>
                  <li>Pilih Send me everything, lalu Add webhook. Yang rutin tidak akan dikirim ke Discord.</li>
                </Langkah>
                <Salin label="Payload URL" nilai={kunci.alamatGithub} />
                <Salin label="Secret" nilai={kunci.kunciGithub} />
                <Tautan href={WEBHOOK_GITHUB}>Buat webhook GitHub</Tautan>
              </>
            ) : (
              <p className="text-sm text-slate-500">Buka kunci sambungan dulu untuk melihat langkahnya.</p>
            )}
          </Bagian>

          <Bagian
            judul="Akun GitHub dan Cloudflare lewat email"
            isi="GitHub hanya mengabari soal akun lewat email: perangkat baru, reset sandi, token baru. Gmail meneruskannya ke sini."
            aktif={Boolean(diterima('email'))}
            keterangan={diterima('email') ? `Terakhir ${waktu(diterima('email') as number)}` : 'Belum tersambung'}
          >
            {kunci ? (
              <>
                <Langkah>
                  <li>Buka Gmail di komputer, Add a forwarding address, tempel alamat di bawah.</li>
                  <li>Kode konfirmasinya muncul di Discord #peringatan. Masukkan kode itu di Gmail.</li>
                  <li>Biarkan Disable forwarding tetap terpilih supaya email lain tidak ikut.</li>
                  <li>Tempel saringan di kotak pencarian Gmail, klik ikon filter, Create filter, lalu centang Forward it to alamat ini.</li>
                </Langkah>
                <Salin label="Alamat penerusan" nilai={kunci.alamatEmail} />
                <Salin label="Saringan Gmail" nilai={SARINGAN_GMAIL} />
                <Tautan href={PENERUSAN_GMAIL}>Buka setelan Gmail</Tautan>
                <p className="text-xs text-slate-500">Yang dikirim ke Discord hanya judul emailnya. Isi dan kode tidak ikut dan tidak disimpan.</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">Buka kunci sambungan dulu untuk melihat langkahnya.</p>
            )}
          </Bagian>

          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-slate-900">Yang tidak bisa dipantau</h2>
            <p className="mt-2 text-sm text-slate-500">
              Salah sandi di halaman login GitHub dan Cloudflare tidak bisa dikirim otomatis ke sini. Alarm baru bunyi kalau ada yang lolos sandi atau ada perubahan. Karena itu
              verifikasi 2 langkah di kedua akun harus tetap menyala.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
