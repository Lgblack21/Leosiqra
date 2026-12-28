'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { useSignedInHome } from '@/lib/useSignedInHome';
import { PilihBahasaSitus } from '@/components/situs/BahasaSitus';
import { useDiToko } from '@/lib/useDiToko';
import { Merek } from '@/components/situs/Merek';
import { cn } from '@/lib/utils';
import { useLangDokumen, useTeks, type Teks } from '@/lib/bahasa/teks';

// `beda`: kunci kamus kalau kata Indonesianya punya arti lain di layar dalam aplikasi.
const SECTIONS: { id: string; label: string; beda?: Teks }[] = [
  { id: 'fitur', label: 'Fitur' },
  { id: 'harga', label: 'Harga', beda: 'Harga paket' },
  { id: 'tentang', label: 'Tentang' },
  { id: 'bantuan', label: 'Bantuan' },
];

const tombol =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 fs-14 font-bold transition-colors sm:px-5';

// Navbar semua halaman publik website (beranda, panduan, kontak, syarat & privasi, /install).
export const Navbar = () => {
  const { b, tr, trBebas } = useTeks(true);
  const [isOpen, setIsOpen] = useState(false);
  useLangDokumen();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);
  const router = useRouter();
  const pathname = usePathname();
  // Sudah masuk → ganti Masuk/Daftar Gratis dengan tombol kembali ke menu utama.
  const homeHref = useSignedInHome();
  // Bagian beranda website (harga dll.) tidak ditautkan dari aplikasi toko.
  const bagian = useDiToko() ? [] : SECTIONS;

  // Scroll ke section di landing page tanpa nambah "#..." ke URL. Kalau
  // sedang di halaman lain (mis. /hubungi-kami), pindah dulu ke "/" lewat
  // sessionStorage handoff, lalu page.tsx yang scroll setelah render.
  const goToSection = (id: string) => {
    setIsOpen(false);
    if (pathname === '/') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      sessionStorage.setItem('leosiqra-scroll-target', id);
      router.push('/');
    }
  };

  return (
    <header
      className={cn(
        'situs fixed inset-x-0 top-0 z-50 border-b bg-white/95 transition-[border-color,box-shadow] duration-300',
        scrolled || isOpen ? 'border-slate-200 shadow-[0_8px_24px_-20px_rgba(7,27,89,0.5)]' : 'border-transparent',
      )}
    >
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Merek tinggi={26} />

        <nav aria-label={tr('Menu utama')} className="hidden items-center gap-1 lg:flex">
          {bagian.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToSection(s.id)}
              className="min-h-11 rounded-lg px-4 fs-15 font-semibold text-slate-700 transition-colors hover:text-brand-blue"
            >
              {b !== 'id' && s.beda ? tr(s.beda) : trBebas(s.label)}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <PilihBahasaSitus className="max-sm:hidden" />
          {homeHref ? (
            <Link href={homeHref} className={`${tombol} bg-brand-blue text-white hover:bg-indigo-700`}>
              <ArrowLeft size={16} aria-hidden />
              <span className="hidden sm:inline">{tr('Kembali ke menu utama')}</span>
              <span className="sm:hidden">{tr('Menu utama')}</span>
            </Link>
          ) : (
            <>
              <Link
                href="/auth/login"
                className={`${tombol} border border-slate-200 text-brand-navy hover:bg-brand-soft max-sm:hidden`}
              >
                {tr('Login')}
              </Link>
              <Link
                href="/auth/register"
                className={`${tombol} bg-brand-blue text-white hover:bg-indigo-700 max-[359px]:hidden`}
              >
                {tr('Daftar Gratis')}
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? tr('Tutup menu') : tr('Buka menu')}
            aria-expanded={isOpen}
            aria-controls="menu-hp"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-brand-navy transition-colors hover:bg-brand-soft lg:hidden"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isOpen && (
        <nav
          id="menu-hp"
          aria-label={tr('Menu utama')}
          className="auth-enter max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-slate-100 bg-white px-4 pb-6 pt-2 sm:px-6 lg:hidden"
        >
          {bagian.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToSection(s.id)}
              className="flex min-h-[52px] w-full items-center border-b border-slate-100 text-left fs-16 font-semibold text-brand-navy"
            >
              {b !== 'id' && s.beda ? tr(s.beda) : trBebas(s.label)}
            </button>
          ))}
          <PilihBahasaSitus className="mt-3 sm:hidden" />
          {!homeHref && (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:hidden">
              <Link href="/auth/login" className={`${tombol} border border-slate-200 text-brand-navy`}>
                {tr('Login')}
              </Link>
              <Link href="/auth/register" className={`${tombol} bg-brand-blue text-white`}>
                {tr('Daftar Gratis')}
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
};
