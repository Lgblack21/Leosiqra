'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';
import { tombolGaris } from '@/components/situs/gaya';
import { cn } from '@/lib/utils';

const tautan = 'font-bold text-brand-blue hover:underline';

const FAQ: { t: string; j: React.ReactNode }[] = [
  {
    t: 'Apa itu Leosiqra?',
    j: 'Aplikasi pencatat keuangan pribadi. Anda mencatat pemasukan, pengeluaran, tabungan, hutang, kartu kredit, investasi, dan usaha di satu akun, lalu melihat ringkasannya. Leosiqra bukan bank, tidak memegang uang Anda, dan tidak memberi saran investasi.',
  },
  {
    t: 'Bagaimana cara mendaftar?',
    j: (
      <>
        Buka{' '}
        <Link href="/auth/register" className={tautan}>
          halaman daftar
        </Link>
        , isi nama, email, dan kata sandi, atau pakai akun Google. Masa coba 14 hari langsung berjalan, tanpa kartu kredit.
      </>
    ),
  },
  {
    t: 'Apa perbedaan paket Basic, PRO, dan MAX?',
    j: 'Pencatatan, anggaran, laporan, investasi, dan pajak ada di semua paket. Yang berbeda adalah jatah AI per hari, jumlah dompet bersama, dan jumlah akun tim Usahaku. PRO dan MAX juga membuka program Olahragaku, fitur PRO Usahaku, dan sambungan ke Claude atau ChatGPT.',
  },
  {
    t: 'Bagaimana keamanan data saya?',
    j: (
      <>
        Data dikirim lewat HTTPS dan terikat ke akun Anda. Kata sandi disimpan dalam bentuk hash, bukan teks asli, dan
        verifikasi 2 langkah bisa Anda aktifkan. Kalau Anda memakai fitur AI, data yang diperlukan dikirim ke penyedia AI
        untuk diproses. Rinciannya ada di{' '}
        <Link href="/privacy" className={tautan}>
          Kebijakan Privasi
        </Link>
        .
      </>
    ),
  },
  {
    t: 'Bagaimana cara berlangganan?',
    j: 'Masuk ke akun, buka Paket & Top up, pilih paket dan lamanya, lalu bayar lewat transfer bank atau QRIS dan unggah buktinya. Paket aktif setelah pembayaran diperiksa tim kami, paling lama 1×24 jam.',
  },
  {
    t: 'Bagaimana cara menghubungi bantuan?',
    j: (
      <>
        Lewat WhatsApp atau email di halaman{' '}
        <Link href="/hubungi-kami" className={tautan}>
          Hubungi Kami
        </Link>
        . Untuk lupa kata sandi, Anda bisa{' '}
        <Link href="/auth/forgot-password" className={tautan}>
          mengaturnya ulang sendiri
        </Link>
        .
      </>
    ),
  },
];

export function FaqSection() {
  const id = useId();
  const [buka, setBuka] = useState<number | null>(0);
  return (
    <section id="bantuan" className="scroll-mt-24 px-5 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
        <Reveal>
          <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] text-brand-navy sm:text-4xl">
            Pertanyaan yang sering muncul
          </h2>
          <p className="mt-4 max-w-sm leading-relaxed text-slate-600">
            Belum ketemu jawabannya? Tim kami membalas lewat WhatsApp dan email.
          </p>
          <Link href="/hubungi-kami" className={`${tombolGaris} mt-6`}>
            Hubungi kami
          </Link>
        </Reveal>
        <Reveal delay={0.08} className="divide-y divide-slate-200 border-y border-slate-200">
          {FAQ.map((f, i) => {
            const aktif = buka === i;
            return (
              <div key={f.t}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={aktif}
                    aria-controls={`${id}-${i}`}
                    onClick={() => setBuka(aktif ? null : i)}
                    className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left fs-16 font-bold text-brand-navy transition-colors hover:text-brand-blue"
                  >
                    {f.t}
                    <ChevronDown
                      size={20}
                      aria-hidden
                      className={cn('shrink-0 text-brand-blue transition-transform duration-300', aktif && 'rotate-180')}
                    />
                  </button>
                </h3>
                {/* Tinggi dianimasikan lewat grid-template-rows; isi yang tertutup tidak bisa difokus (inert). */}
                <div
                  id={`${id}-${i}`}
                  inert={!aktif}
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none',
                    aktif ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="pb-5 pr-8 fs-15 leading-relaxed text-slate-600">{f.j}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
