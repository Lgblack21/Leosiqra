'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Eye, EyeOff, UserX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { auth } from '@/lib/cf-client';
import { onAuthStateChanged, type User as AuthUser } from '@/lib/cf-auth';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { Modal } from '@/components/ui/Modal';

// Hapus akun sendiri (POST /api/member/account/delete). Wajib ada di dalam
// aplikasi untuk Google Play & App Store. Dipasang di Pengaturan web (Lainnya →
// Zona berbahaya) dan Profil /app. Server memeriksa ulang frasa & sandi.
const CONFIRM_WORD = 'HAPUS AKUN';

export function HapusAkunButton({ className, afterPath = '/' }: { className?: string; afterPath?: string }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const needsPassword = user?.hasPassword !== false;

  const close = () => {
    if (loading || done) return;
    setOpen(false);
    setPw('');
    setConfirmText('');
    setError('');
  };

  const submit = async () => {
    setError('');
    if (needsPassword && !pw) {
      setError('Masukkan kata sandi saat ini.');
      return;
    }
    if (confirmText.trim().toUpperCase() !== CONFIRM_WORD) {
      setError(`Ketik persis "${CONFIRM_WORD}" untuk konfirmasi.`);
      return;
    }
    setLoading(true);
    try {
      await cloudflareApi('/api/member/account/delete', {
        method: 'POST',
        json: { confirm: confirmText, ...(needsPassword ? { currentPassword: pw } : {}) },
      });
      setDone(true);
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch {
        /* diblokir — tidak apa-apa */
      }
      setTimeout(() => {
        window.location.replace(afterPath);
      }, 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus akun. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex w-full items-center justify-center gap-2 rounded-full border border-rose-200 bg-white py-3 fs-15 font-bold text-rose-600 hover:bg-rose-50',
          className,
        )}
      >
        <UserX size={16} /> Hapus akun
      </button>

      <Modal isOpen={open} onClose={close} title="Hapus Akun" maxWidth="max-w-md">
        {done ? (
          <p className="rounded-xl bg-emerald-50 p-5 text-center text-sm text-emerald-700">
            Akunmu sudah dihapus. Terima kasih sudah memakai Leosiqra.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-rose-50 p-4">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-500" />
              <p className="text-xs leading-relaxed text-rose-600">
                Akun dan <strong>semua datanya</strong> (transaksi, rekening, tabungan, investasi, lampiran, saldo LSQ,
                masa PRO) dihapus <strong>permanen</strong> dan tidak bisa dikembalikan. Saldo LSQ yang tersisa hangus.
              </p>
            </div>
            {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">{error}</p>}
            {needsPassword ? (
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Kata sandi saat ini"
                  className="w-full rounded-xl bg-slate-50 px-4 py-3 pr-11 text-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-rose-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 p-4 fs-12 leading-relaxed text-slate-500">
                Akun ini masuk pakai Google, jadi sesi yang aktif jadi bukti identitas. Ketik frasa konfirmasi di bawah.
              </p>
            )}
            <label className="block fs-12 text-slate-500">
              Ketik &quot;{CONFIRM_WORD}&quot; untuk konfirmasi
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={CONFIRM_WORD}
                className="mt-1.5 w-full rounded-xl bg-slate-50 px-4 py-3 text-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-rose-200"
              />
            </label>
            <button
              type="button"
              onClick={submit}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-600 py-3.5 text-sm font-bold text-white disabled:bg-slate-300"
            >
              {loading ? 'Menghapus…' : 'Hapus akun permanen'}
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}
