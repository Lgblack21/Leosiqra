'use client';

import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, Loader2, Lock, Send } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { cn } from '@/lib/utils';

type Sumber = 'situs' | 'cloudflare' | 'github' | 'email';
type Status = {
  discord: boolean;
  cloudflareTersambung: boolean;
  pin: boolean;
  email: string;
  status: Record<Sumber, { diterima: number | null; galat: string | null }> & { habisCloudflare?: number | null } | null;
};
type Kunci = { alamatGithub?: string; kunciGithub?: string; alamatEmail?: string };
type Terbuka = { bagian: Sumber; saatAktif: boolean; kunci: Kunci };
type Pesan = { baik: boolean; teks: string } | null;

const TOKEN_CLOUDFLARE = `https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=${encodeURIComponent('[{"key":"account_settings","type":"read"}]')}&accountId=*&zoneId=all&name=${encodeURIComponent('Alarm Leosiqra')}`;
const WEBHOOK_GITHUB = 'https://github.com/Lgblack21/Leosiqra/settings/hooks/new';
const DAFTAR_WEBHOOK = 'https://github.com/Lgblack21/Leosiqra/settings/hooks';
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

function IsianAngka({ label, nilai, ubah, rahasia = false, fokus = false }: { label: string; nilai: string; ubah: (v: string) => void; rahasia?: boolean; fokus?: boolean }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-slate-500">{label}</span>
      <input
        type={rahasia ? 'password' : 'text'}
        inputMode="numeric"
        autoComplete={rahasia ? 'off' : 'one-time-code'}
        maxLength={6}
        autoFocus={fokus}
        value={nilai}
        onChange={(e) => ubah(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className={cn(ISIAN, 'font-mono tracking-[0.3em]')}
      />
    </label>
  );
}

function AturPin({
  ada,
  email,
  sibuk,
  jalankan,
}: {
  ada: boolean;
  email: string;
  sibuk: string | null;
  jalankan: (aksi: string, berhasil: string, lain?: Record<string, string>) => Promise<unknown>;
}) {
  const [terkirim, setTerkirim] = useState(false);
  const [kode, setKode] = useState('');
  const [pin, setPin] = useState('');
  const [ulang, setUlang] = useState('');
  const putar = (aksi: string) => sibuk === aksi && <Loader2 size={16} className="animate-spin" />;
  const selesai = () => {
    setTerkirim(false);
    setKode('');
    setPin('');
    setUlang('');
  };
  const minta = async () => {
    if (await jalankan('kode-pin', `Kode terkirim ke ${email}. Cek juga folder spam.`)) setTerkirim(true);
  };
  const simpan = async () => {
    if (await jalankan('simpan-pin', 'PIN tersimpan.', { kode, pin })) selesai();
  };
  return (
    <Bagian
      judul="PIN"
      isi="PIN 6 angka dipakai untuk membuka dan mengubah sambungan di bawah. Menggantinya hanya bisa dari Discord."
      aktif={ada}
      keterangan={ada ? 'PIN aktif' : 'Belum dibuat'}
    >
      {ada ? (
        <Langkah>
          <li>Lupa atau mau ganti? Tekan Ganti PIN di pesan bot di Discord #peringatan. Tombolnya juga ikut kalau kamu klik Kirim tes di atas.</li>
          <li>Kode dikirim ke {email}. Isi kode dan PIN baru di jendela yang muncul di Discord, jangan ditulis di chat.</li>
        </Langkah>
      ) : !terkirim ? (
        <button type="button" onClick={minta} disabled={sibuk !== null} className={GELAP}>
          {putar('kode-pin')} Buat PIN
        </button>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            simpan();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <IsianAngka label="Kode dari email" nilai={kode} ubah={setKode} fokus />
            <IsianAngka label="PIN baru" nilai={pin} ubah={setPin} rahasia />
            <IsianAngka label="Ulangi PIN" nilai={ulang} ubah={setUlang} rahasia />
          </div>
          {ulang.length === 6 && ulang !== pin && <p className="text-sm font-semibold text-rose-700">PIN-nya belum sama.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={sibuk !== null || kode.length !== 6 || pin.length !== 6 || ulang !== pin} className={GELAP}>
              {putar('simpan-pin')} Simpan PIN
            </button>
            <button type="button" onClick={selesai} className={TERANG}>
              Batal
            </button>
            <button type="button" onClick={minta} disabled={sibuk !== null} className={TERANG}>
              {putar('kode-pin')} Kirim ulang kode
            </button>
          </div>
        </form>
      )}
    </Bagian>
  );
}

export default function AdminAlarmPage() {
  const [data, setData] = useState<Status | null>(null);
  const [terbuka, setTerbuka] = useState<Terbuka | null>(null);
  const [diminta, setDiminta] = useState<Sumber | null>(null);
  const [pin, setPin] = useState('');
  const [token, setToken] = useState('');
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
    window.addEventListener('focus', muat);
    return () => window.removeEventListener('focus', muat);
  }, [muat]);

  const tutup = () => {
    setTerbuka(null);
    setDiminta(null);
    setPin('');
    setToken('');
  };

  const jalankan = async (aksi: string, berhasil: string, lain: Record<string, string> = {}) => {
    setSibuk(aksi);
    setPesan(null);
    try {
      const hasil = await cloudflareApi<Kunci>('/api/admin/alarm', { method: 'POST', json: { aksi, ...lain } });
      setPesan(berhasil ? { baik: true, teks: berhasil } : null);
      await muat();
      return hasil;
    } catch (e) {
      setPesan({ baik: false, teks: e instanceof Error ? e.message : 'Gagal. Coba lagi.' });
      return null;
    } finally {
      setSibuk(null);
    }
  };

  const diterima = (s: Sumber) => data?.status?.[s].diterima ?? null;
  const galat = data?.status?.cloudflare.galat ?? null;
  const cloudflareAktif = Boolean(data?.cloudflareTersambung && !galat);
  const aktif = (s: Sumber) => (s === 'cloudflare' ? cloudflareAktif : Boolean(diterima(s)));
  const putar = (aksi: string) => sibuk === aksi && <Loader2 size={16} className="animate-spin" />;
  const isiKunci = (s: Sumber) => (terbuka?.bagian === s && (terbuka.saatAktif || !aktif(s)) ? terbuka.kunci : null);

  const buka = async (bagian: Sumber) => {
    const kunci = await jalankan('buka', '', { bagian, pin });
    if (kunci) {
      setTerbuka({ bagian, saatAktif: aktif(bagian), kunci });
      setDiminta(null);
    } else setPin('');
  };
  const ubahCloudflare = async (aksi: string, berhasil: string) => {
    if (await jalankan(aksi, berhasil, { pin, token: token.trim() })) tutup();
  };
  const gantiKunci = async () => {
    const kunci = await jalankan('ganti-kunci-github', 'Kunci baru sudah dibuat. Kunci lama tidak berlaku lagi.', { pin });
    if (kunci) setTerbuka({ bagian: 'github', saatAktif: false, kunci });
  };

  const pintu = (s: Sumber) => {
    if (!data?.pin) return <p className="text-sm text-slate-500">Buat PIN dulu di atas untuk membuka bagian ini.</p>;
    if (diminta !== s) {
      return (
        <button
          type="button"
          onClick={() => {
            tutup();
            setDiminta(s);
          }}
          className={TERANG}
        >
          <Lock size={14} /> {aktif(s) ? 'Ubah' : 'Sambungkan'}
        </button>
      );
    }
    return (
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          buka(s);
        }}
      >
        <div className="w-40">
          <IsianAngka label="PIN" nilai={pin} ubah={setPin} rahasia fokus />
        </div>
        <button type="submit" disabled={sibuk !== null || pin.length !== 6} className={GELAP}>
          {putar('buka')} Buka
        </button>
        <button type="button" onClick={tutup} className={TERANG}>
          Batal
        </button>
      </form>
    );
  };
  const tombolTutup = (
    <button type="button" onClick={tutup} className={TERANG}>
      Tutup
    </button>
  );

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

          <AturPin ada={data.pin} email={data.email} sibuk={sibuk} jalankan={jalankan} />

          <Bagian
            judul="Cloudflare"
            isi="Login, token baru, dan perubahan di akun Cloudflare, juga serangan DDoS. Dicek tiap 10 menit."
            aktif={cloudflareAktif}
            keterangan={galat ? 'Bermasalah' : cloudflareAktif ? `Dicek ${waktu(diterima('cloudflare') ?? Date.now())}` : 'Belum tersambung'}
          >
            {galat && <p className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{galat}</p>}
            {cloudflareAktif && <MasaToken habis={data.status?.habisCloudflare} />}
            {!isiKunci('cloudflare') ? (
              pintu('cloudflare')
            ) : (
              <>
                <Langkah>
                  <li>Buka halaman token. Izinnya sudah terisi: Account Settings, Read. Cek izinnya cuma satu itu.</li>
                  <li>Di bagian TTL, isi End Date, misalnya satu tahun dari sekarang, supaya token tidak permanen.</li>
                  <li>Continue to summary, lalu Create Token. Salin token dan tempel di sini. Token ini hanya bisa membaca.</li>
                  {cloudflareAktif && <li>Sesudah token baru tersimpan, hapus token lama di Cloudflare.</li>}
                </Langkah>
                <Tautan href={TOKEN_CLOUDFLARE}>Buat token Cloudflare</Tautan>
                <label className="block">
                  <span className="text-xs font-bold text-slate-500">Token Cloudflare</span>
                  <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} className={cn(ISIAN, 'font-mono')} />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => ubahCloudflare('sambung-cloudflare', 'Cloudflare tersambung.')} disabled={sibuk !== null || !token.trim()} className={GELAP}>
                    {putar('sambung-cloudflare')} Tes dan simpan
                  </button>
                  {data.cloudflareTersambung && (
                    <button type="button" onClick={() => ubahCloudflare('putus-cloudflare', 'Sambungan Cloudflare diputus.')} disabled={sibuk !== null} className={TERANG}>
                      {putar('putus-cloudflare')} Putuskan
                    </button>
                  )}
                  {tombolTutup}
                </div>
              </>
            )}
          </Bagian>

          <Bagian
            judul="Repo GitHub"
            isi="Kolaborator baru, kunci deploy, kunci rahasia yang bocor, dan perubahan paksa di branch utama."
            aktif={Boolean(diterima('github'))}
            keterangan={diterima('github') ? `Terakhir ${waktu(diterima('github') as number)}` : 'Belum tersambung'}
          >
            {isiKunci('github') ? (
              <>
                <Langkah>
                  <li>Buka halaman webhook, lalu isi dua kotak di bawah ini.</li>
                  <li>Content type: pilih application/json.</li>
                  <li>Pilih Send me everything, lalu Add webhook. Yang rutin tidak akan dikirim ke Discord.</li>
                </Langkah>
                <Salin label="Payload URL" nilai={isiKunci('github')?.alamatGithub ?? ''} />
                <Salin label="Secret" nilai={isiKunci('github')?.kunciGithub ?? ''} />
                <div className="flex flex-wrap gap-2">
                  <Tautan href={WEBHOOK_GITHUB}>Buat webhook GitHub</Tautan>
                  <button type="button" onClick={gantiKunci} disabled={sibuk !== null} className={TERANG}>
                    {putar('ganti-kunci-github')} Ganti secret
                  </button>
                  {tombolTutup}
                </div>
                <p className="text-xs text-slate-500">
                  Secret pernah kelihatan orang lain? Klik Ganti secret, hapus webhook lama di <a href={DAFTAR_WEBHOOK} target="_blank" rel="noopener noreferrer" className="font-bold underline">GitHub</a>, lalu buat webhook baru.
                  Secret hilang dari halaman ini begitu GitHub tersambung.
                </p>
              </>
            ) : (
              pintu('github')
            )}
          </Bagian>

          <Bagian
            judul="Akun GitHub dan Cloudflare lewat email"
            isi="GitHub hanya mengabari soal akun lewat email: perangkat baru, reset sandi, token baru. Gmail meneruskannya ke sini."
            aktif={Boolean(diterima('email'))}
            keterangan={diterima('email') ? `Terakhir ${waktu(diterima('email') as number)}` : 'Belum tersambung'}
          >
            {isiKunci('email') ? (
              <>
                <Langkah>
                  <li>Buka Gmail di komputer, Add a forwarding address, tempel alamat di bawah.</li>
                  <li>Kode konfirmasinya muncul di Discord #peringatan. Masukkan kode itu di Gmail.</li>
                  <li>Biarkan Disable forwarding tetap terpilih supaya email lain tidak ikut.</li>
                  <li>Tempel saringan di kotak pencarian Gmail, klik ikon filter, Create filter, lalu centang Forward it to alamat ini.</li>
                </Langkah>
                <Salin label="Alamat penerusan" nilai={isiKunci('email')?.alamatEmail ?? ''} />
                <Salin label="Saringan Gmail" nilai={SARINGAN_GMAIL} />
                <div className="flex flex-wrap gap-2">
                  <Tautan href={PENERUSAN_GMAIL}>Buka setelan Gmail</Tautan>
                  {tombolTutup}
                </div>
                <p className="text-xs text-slate-500">Yang dikirim ke Discord hanya judul emailnya. Isi dan kode tidak ikut dan tidak disimpan.</p>
              </>
            ) : (
              pintu('email')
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
