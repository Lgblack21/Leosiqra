'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { isNativeApp } from '@/lib/pwaInstall';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';
import { Modal } from '@/components/ui/Modal';
import { GoogleIcon } from '@/components/auth/AuthLayout';
import { TwoFactorModal } from '@/components/auth/TwoFactorModal';

// Pasang & matikan verifikasi 2 langkah. Server yang membuat kunci dan mengecek kodenya
// (PATCH /api/member/2fa); di sini hanya langkah-langkahnya:
// konfirmasi (kata sandi / Google) → kode authenticator → kode pemulihan.
export type AksiDuaLangkah = 'mulai' | 'matikan';

const isian =
  'w-full rounded-xl bg-slate-50 px-4 py-3 text-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-300';

export function DuaLangkahPengaturan({
  aksi,
  setAksi,
  email,
  hasPassword,
  onChange,
}: {
  aksi: AksiDuaLangkah | null;
  setAksi: (aksi: AksiDuaLangkah | null) => void;
  email: string;
  hasPassword: boolean;
  onChange: (aktif: boolean) => void;
}) {
  const { tr } = useTeks();
  const [password, setPassword] = useState('');
  const [kode, setKode] = useState('');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  // Baru kembali dari konfirmasi Google (?v2l=…).
  const [googleOk, setGoogleOk] = useState(false);
  const [setup, setSetup] = useState<{ secret: string; uri: string; setupToken: string } | null>(null);
  const [pemulihan, setPemulihan] = useState<string[] | null>(null);
  const [disalin, setDisalin] = useState(false);

  const tutup = () => {
    setAksi(null);
    setPassword('');
    setKode('');
    setGalat('');
    setGoogleOk(false);
    setSetup(null);
  };

  const mulai = async (currentPassword?: string) => {
    setSibuk(true);
    setGalat('');
    try {
      setSetup(
        await cloudflareApi<{ secret: string; uri: string; setupToken: string }>('/api/member/2fa', {
          method: 'PATCH',
          json: { aksi: 'mulai', currentPassword },
        }),
      );
      setPassword('');
    } catch (e) {
      setGoogleOk(false);
      setGalat(e instanceof Error ? e.message : tr('Gagal mengaktifkan 2FA.'));
    } finally {
      setSibuk(false);
    }
  };

  const mulaiRef = useRef(mulai);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('v2l');
    if (v !== 'mulai' && v !== 'matikan') return;
    const err = params.get('v2l_galat');
    params.delete('v2l');
    params.delete('v2l_galat');
    const sisa = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (sisa ? `?${sisa}` : ''));
    setAksi(v);
    if (err) setGalat(err);
    else {
      setGoogleOk(true);
      if (v === 'mulai') void mulaiRef.current();
    }
  }, [setAksi]);

  const matikan = async () => {
    setSibuk(true);
    setGalat('');
    try {
      await cloudflareApi('/api/member/2fa', {
        method: 'PATCH',
        json: { disable: true, ...(hasPassword ? { currentPassword: password } : { code: kode }) },
      });
      onChange(false);
      tutup();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : tr('Gagal menonaktifkan 2FA.'));
    } finally {
      setSibuk(false);
    }
  };

  const aktifkan = async (code: string) => {
    const r = await cloudflareApi<{ recoveryCodes?: string[] }>('/api/member/2fa', {
      method: 'PATCH',
      json: { aksi: 'aktifkan', setupToken: setup?.setupToken, code },
    });
    onChange(true);
    tutup();
    if (r.recoveryCodes?.length) setPemulihan(r.recoveryCodes);
  };

  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    if (sibuk) return;
    if (hasPassword && !password) return setGalat(tr('Masukkan password saat ini.'));
    if (aksi === 'mulai') void mulai(password);
    else void matikan();
  };

  const butuhGoogle = !hasPassword && !googleOk;
  const googleHref = `/api/auth/google?reauth=${aksi}${typeof window !== 'undefined' && window.location.pathname.startsWith('/app') ? '&app=1' : ''}`;

  return (
    <>
      <Modal
        isOpen={aksi !== null && !setup}
        onClose={tutup}
        title={aksi === 'matikan' ? tr('Nonaktifkan 2FA') : tr('Konfirmasi dulu')}
        maxWidth="max-w-sm"
      >
        <form onSubmit={kirim} className="space-y-4">
          <p className="text-sm text-slate-500">
            {butuhGoogle
              ? isNativeApp()
                ? tr('Akun ini masuk dengan Google. Buka leosiqra.com di browser untuk mengatur verifikasi 2 langkah.')
                : tr('Pastikan ini kamu: pilih lagi akun Google yang kamu pakai di Leosiqra.')
              : !hasPassword && aksi === 'mulai'
                ? tr('Memproses…')
                : !hasPassword
                  ? tr('Masukkan kode dari aplikasi authenticator, atau satu kode pemulihan.')
                  : aksi === 'matikan'
                    ? tr('Menonaktifkan 2FA mengurangi keamanan akun. Masukkan kata sandi saat ini untuk melanjutkan.')
                    : tr('Masukkan kata sandi saat ini untuk memasang verifikasi 2 langkah.')}
          </p>
          {galat && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600"><TeksBebas isi={galat} /></p>}
          {!hasPassword && googleOk && aksi === 'mulai' ? null : butuhGoogle ? (
            !isNativeApp() && (
              <a
                href={googleHref}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700"
              >
                <GoogleIcon size={18} /> {tr('Lanjutkan dengan Google')}
              </a>
            )
          ) : (
            <>
              {hasPassword ? (
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tr('Kata sandi saat ini')}
                  className={isian}
                />
              ) : (
                aksi === 'matikan' && (
                  <input
                    autoComplete="one-time-code"
                    value={kode}
                    onChange={(e) => setKode(e.target.value)}
                    placeholder={tr('Kode')}
                    className={isian}
                  />
                )
              )}
              <button
                type="submit"
                disabled={sibuk}
                className={`w-full rounded-full py-3 text-sm font-bold text-white disabled:bg-slate-300 ${aksi === 'matikan' ? 'bg-rose-600' : 'bg-slate-900'}`}
              >
                {sibuk ? tr('Memproses…') : aksi === 'matikan' ? tr('Nonaktifkan 2FA') : tr('Lanjut')}
              </button>
            </>
          )}
        </form>
      </Modal>

      <TwoFactorModal
        isOpen={setup !== null}
        onClose={tutup}
        mode="setup"
        email={email}
        setup={setup ?? undefined}
        onVerify={aktifkan}
      />

      <Modal
        isOpen={pemulihan !== null}
        onClose={() => setPemulihan(null)}
        title={tr('Simpan kode pemulihan')}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            {tr(
              '2FA sudah aktif. Kalau HP authenticator hilang, satu kode ini bisa dipakai untuk masuk. Tiap kode hanya berlaku sekali, dan daftar ini tidak ditampilkan lagi.',
            )}
          </p>
          <ul className="grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-4 text-center font-mono text-sm font-bold text-slate-900 ring-1 ring-slate-200 sm:grid-cols-2">
            {pemulihan?.map((k) => (
              <li key={k} className="whitespace-nowrap">
                {k}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText((pemulihan ?? []).join('\n')).then(() => {
                setDisalin(true);
                setTimeout(() => setDisalin(false), 2000);
              });
            }}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700"
          >
            {disalin ? <Check size={16} /> : <Copy size={16} />} {tr('Salin semua kode')}
          </button>
          <button
            type="button"
            onClick={() => setPemulihan(null)}
            className="w-full rounded-full bg-slate-900 py-3 text-sm font-bold text-white"
          >
            {tr('Sudah kusimpan')}
          </button>
        </div>
      </Modal>
    </>
  );
}
