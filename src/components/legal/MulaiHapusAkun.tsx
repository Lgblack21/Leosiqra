'use client';

import { UserX } from 'lucide-react';
import { useBahasa } from '@/lib/bahasaDepan';
import { NEXT_PRIVASI } from '@/lib/authNext';
import { useSignedInHome } from '@/lib/useSignedInHome';

/** Tombol di /delete-account: langsung ke Pusat Privasi, atau ke login dulu kalau belum masuk. */
export function MulaiHapusAkun() {
  const id = useBahasa() === 'id';
  const beranda = useSignedInHome();
  const tujuan = beranda === '/app' ? '/app/privasi' : NEXT_PRIVASI;
  return (
    <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-brand-navy p-5 text-white sm:flex-row sm:items-center sm:p-6">
      <p className="fs-16 leading-relaxed">
        {beranda
          ? id
            ? 'Anda sudah masuk. Tombol hapus akun ada di bagian bawah Privasi & keamanan.'
            : 'You are signed in. The delete button is at the bottom of Privacy & security.'
          : id
            ? 'Masuk dulu supaya kami tahu akun itu milik Anda.'
            : 'Sign in first so we know the account is yours.'}
      </p>
      <a
        href={beranda ? tujuan : `/auth/login?next=${encodeURIComponent(NEXT_PRIVASI)}`}
        className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-5 fs-14 font-bold text-brand-navy"
      >
        <UserX size={17} aria-hidden />
        {beranda ? (id ? 'Buka Privasi & keamanan' : 'Open Privacy & security') : id ? 'Masuk untuk menghapus' : 'Sign in to delete'}
      </a>
    </div>
  );
}
