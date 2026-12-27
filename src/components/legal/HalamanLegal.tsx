'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, ChevronDown, FileText } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { LandingFooter } from '@/components/LandingFooter';
import { Kaya } from '@/components/situs/Kaya';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { hideDigitalPurchases } from '@/lib/storeBuild';
import { setBahasa, useBahasa } from '@/lib/bahasaDepan';
import { EMAIL_RESMI } from '@/lib/kontak';
import { cn } from '@/lib/utils';
import { rapikanPengelola, type Pengelola } from '@/lib/legal/pengelola';
import type { BahasaLegal, Dokumen } from '@/lib/legal/dokumen/tipe';

const BERLAKU = { id: '28 Desember 2026', en: '28 December 2026' };
const DAFTAR: { path: string; id: string; en: string }[] = [
  { path: '/privacy', id: 'Kebijakan Privasi', en: 'Privacy Policy' },
  { path: '/terms', id: 'Syarat & Ketentuan', en: 'Terms & Conditions' },
  { path: '/cookies', id: 'Kebijakan Cookie', en: 'Cookie Policy' },
  { path: '/payment-policy', id: 'Kebijakan Pembayaran', en: 'Payment Policy' },
  { path: '/refund-policy', id: 'Kebijakan Refund', en: 'Refund Policy' },
  { path: '/lsq-policy', id: 'Kebijakan LSQ', en: 'LSQ Policy' },
  { path: '/delete-account', id: 'Hapus Akun', en: 'Delete Account' },
  { path: '/contact', id: 'Kontak & Pengaduan', en: 'Contact & Complaints' },
];
const T = {
  id: {
    berlaku: 'Berlaku sejak',
    diperbarui: 'Diperbarui',
    isi: 'Daftar isi',
    lain: 'Dokumen lain',
    pengelola: 'Pengelola Leosiqra',
    nama: 'Nama',
    nib: 'NIB',
    alamat: 'Alamat korespondensi',
    email: 'Email',
    telepon: 'Telepon / WhatsApp',
    pse: 'Tanda daftar PSE',
    perorangan: 'Usaha perseorangan',
    kosong: 'Belum dilengkapi',
    gagal: 'Data pengelola belum bisa dimuat. Hubungi kami lewat email di bawah ini.',
    bahasa: 'Bahasa dokumen',
  },
  en: {
    berlaku: 'Effective from',
    diperbarui: 'Updated',
    isi: 'Contents',
    lain: 'Other documents',
    pengelola: 'Operator of Leosiqra',
    nama: 'Name',
    nib: 'Business ID (NIB)',
    alamat: 'Correspondence address',
    email: 'Email',
    telepon: 'Phone / WhatsApp',
    pse: 'Electronic system (PSE) registration',
    perorangan: 'Sole proprietor',
    kosong: 'Not provided yet',
    gagal: 'Operator details could not be loaded. Contact us by the email below.',
    bahasa: 'Document language',
  },
};

type Bagian = { id: string; judul: string; blok: Blok[] };
type Blok = { jenis: 'p'; teks: string } | { jenis: 'ul' | 'ol'; butir: string[] } | { jenis: 'tabel'; baris: string[][] };

/** Teks dokumen (lihat dokumen/tipe.ts) → bagian-bagian siap tampil. */
function urai(isi: string): Bagian[] {
  const hasil: Bagian[] = [];
  let sambung = false;
  for (const mentah of isi.split('\n')) {
    const baris = mentah.trim();
    if (!baris) {
      sambung = false;
      continue;
    }
    if (baris.startsWith('## ')) {
      const [id, judul] = baris.slice(3).split(' | ');
      hasil.push({ id, judul, blok: [] });
      continue;
    }
    const blok = hasil[hasil.length - 1].blok;
    const akhir = sambung ? blok[blok.length - 1] : undefined;
    const butir = /^(?:- |\d+\. )(.*)$/.exec(baris);
    if (baris.startsWith('| ')) {
      const sel = baris.slice(1, -1).split(' | ').map((s) => s.trim());
      if (akhir?.jenis === 'tabel') akhir.baris.push(sel);
      else blok.push({ jenis: 'tabel', baris: [sel] });
    } else if (butir) {
      const jenis = baris.startsWith('- ') ? 'ul' : 'ol';
      if (akhir?.jenis === jenis) akhir.butir.push(butir[1]);
      else blok.push({ jenis, butir: [butir[1]] });
    } else blok.push({ jenis: 'p', teks: baris });
    sambung = true;
  }
  return hasil;
}

// Email dalam teks ikut jadi tautan mailto.
const Teks = ({ teks, email }: { teks: string; email: string }) =>
  teks
    .replaceAll('{emailPrivasi}', email)
    .split(/(?<![\w./(])([\w.-]+@[\w-]+\.[\w.]*\w)/)
    .map((s, i) =>
      i % 2 ? (
        <a key={i} href={`mailto:${s}`}>
          {s}
        </a>
      ) : (
        <Kaya key={i} teks={s} />
      ),
    );

function IsiBlok({ blok, email }: { blok: Blok; email: string }) {
  if (blok.jenis === 'p')
    return (
      <p>
        <Teks teks={blok.teks} email={email} />
      </p>
    );
  if (blok.jenis === 'tabel') {
    const [kepala, ...isi] = blok.baris;
    return (
      <div
        className="-mx-1 overflow-x-auto rounded-xl ring-1 ring-slate-200"
        tabIndex={0}
        role="region"
        aria-label={kepala.join(', ')}
      >
        <table className="w-full min-w-[30rem] border-collapse text-left fs-14">
          <thead>
            <tr className="bg-slate-50">
              {kepala.map((k) => (
                <th key={k} scope="col" className="px-4 py-2.5 font-bold text-slate-900">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isi.map((b) => (
              <tr key={b[0]} className="border-t border-slate-200 align-top">
                {b.map((sel, i) => (
                  <td key={i} className={cn('px-4 py-2.5', i === 0 && 'font-semibold text-slate-800')}>
                    <Teks teks={sel} email={email} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const Daftar = blok.jenis;
  return (
    <Daftar>
      {blok.butir.map((b) => (
        <li key={b}>
          <Teks teks={b} email={email} />
        </li>
      ))}
    </Daftar>
  );
}

/** Kerangka semua dokumen legal: dua bahasa, tanggal berlaku, identitas pengelola, daftar isi, dan navigasi antar dokumen. */
export function HalamanLegal({ dok, children }: { dok: Dokumen; children?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const b: BahasaLegal = useBahasa() === 'id' ? 'id' : 'en';
  const t = T[b];
  const bagian = useMemo(() => urai(dok.isi[b]), [dok, b]);
  const [aktif, setAktif] = useState(bagian[0]?.id);
  const [pengelola, setPengelola] = useState<Pengelola | 'gagal' | null>(null);
  const [diToko, setDiToko] = useState(false);

  useEffect(() => {
    // Tautan ?lang=en (mis. dari Play Console) langsung membuka versi Inggris.
    const lang = new URLSearchParams(window.location.search).get('lang');
    if (lang === 'id' || lang === 'en') setBahasa(lang);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- baru bisa dibaca di browser
    setDiToko(hideDigitalPurchases());
    cloudflareApi<{ item: unknown }>('/api/public/pengelola')
      .then((r) => setPengelola(rapikanPengelola(r.item)))
      .catch(() => setPengelola('gagal'));
  }, []);

  useEffect(() => {
    const els = bagian.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver(
      (entries) => {
        const tampak = entries
          .filter((e) => e.isIntersecting)
          .sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top);
        if (tampak[0]) setAktif(tampak[0].target.id);
      },
      { rootMargin: '-20% 0px -65% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [bagian]);

  const p = pengelola && pengelola !== 'gagal' ? pengelola : null;
  const email = p?.emailPrivasi || EMAIL_RESMI.support;
  const identitas: [string, string][] = p
    ? [
        [t.nama, p.nama ? `${p.nama} (${t.perorangan})` : t.kosong],
        [t.nib, p.nib || t.kosong],
        [t.alamat, p.alamat || t.kosong],
        [t.email, email],
        ...(p.telepon ? [[t.telepon, p.telepon] as [string, string]] : []),
        ...(p.pse ? [[t.pse, p.pse] as [string, string]] : []),
      ]
    : [];

  const daftarIsi = (
    <nav aria-label={t.isi} className="space-y-0.5">
      {bagian.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-current={aktif === s.id ? 'location' : undefined}
          className={cn(
            'block rounded-lg px-3 py-2 fs-14 leading-snug transition-colors',
            aktif === s.id ? 'bg-brand-soft font-bold text-brand-blue' : 'text-slate-600 hover:text-slate-900',
          )}
        >
          {s.judul}
        </a>
      ))}
    </nav>
  );

  return (
    <div lang={b} className="situs flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">
        <div className="bg-brand-soft px-5 pb-12 pt-32 sm:px-6 sm:pt-36">
          <motion.div
            className="mx-auto max-w-5xl"
            initial={reduce ? false : { y: 12 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="mb-6 inline-flex rounded-xl bg-white p-1 ring-1 ring-slate-200" role="group" aria-label={t.bahasa}>
              {(['id', 'en'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  lang={k}
                  aria-pressed={b === k}
                  onClick={() => setBahasa(k)}
                  className={cn('min-h-9 rounded-lg px-3.5 fs-14 font-semibold', b === k ? 'bg-brand-navy text-white' : 'text-slate-600')}
                >
                  {k === 'id' ? 'Bahasa Indonesia' : 'English'}
                </button>
              ))}
            </div>
            <h1 className="text-balance text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{dok.judul[b]}</h1>
            <p className="mt-4 max-w-2xl fs-16 leading-relaxed text-slate-600">{dok.intro[b]}</p>
            <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 fs-14 text-slate-600">
              <span className="inline-flex items-center gap-2">
                <CalendarDays size={16} aria-hidden /> {t.berlaku} {BERLAKU[b]}
              </span>
              <span>
                {t.diperbarui} {BERLAKU[b]}
              </span>
            </p>
          </motion.div>
        </div>

        <div className="px-5 pb-20 pt-10 sm:px-6">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 lg:grid-cols-[230px_1fr]">
            <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
              <details className="group rounded-2xl p-2 ring-1 ring-slate-200 lg:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 fs-14 font-bold text-slate-800">
                  {t.isi} <ChevronDown size={16} aria-hidden className="text-slate-500 transition-transform group-open:rotate-180" />
                </summary>
                {daftarIsi}
              </details>
              <div className="hidden lg:block">
                <p className="mb-2 px-3 fs-14 font-bold text-slate-900">{t.isi}</p>
                {daftarIsi}
              </div>
            </aside>

            <div className="min-w-0">
              {children}
              <section aria-labelledby="pengelola-h" className="mb-10 rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200 sm:p-6">
                <h2 id="pengelola-h" className="fs-16 font-bold text-slate-900">
                  {t.pengelola}
                </h2>
                {pengelola === 'gagal' ? (
                  <p className="mt-2 fs-14 text-slate-600">
                    {t.gagal}{' '}
                    <a href={`mailto:${email}`} className="font-bold text-brand-blue">
                      {email}
                    </a>
                  </p>
                ) : (
                  <dl className="mt-3 grid min-h-28 gap-x-6 gap-y-1.5 fs-14 sm:grid-cols-[13rem_1fr]">
                    {identitas.map(([k, v]) => (
                      <div key={k} className="contents">
                        <dt className="text-slate-500">{k}</dt>
                        <dd className={cn('mb-1.5 whitespace-pre-line sm:mb-0', v === t.kosong ? 'text-slate-500' : 'font-semibold text-slate-900')}>
                          {v === email ? (
                            <a href={`mailto:${email}`} className="text-brand-blue">
                              {email}
                            </a>
                          ) : (
                            v
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>

              {bagian.map((s) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24 border-t border-slate-200 py-8 first-of-type:border-0">
                  <h2 id={`${s.id}-h`} className="text-2xl font-bold leading-snug tracking-tight text-slate-900">
                    {s.judul}
                  </h2>
                  <div className="legal-body mt-4 space-y-3 fs-16 leading-relaxed text-slate-600">
                    {s.blok.map((bl, i) => (
                      <IsiBlok key={i} blok={bl} email={email} />
                    ))}
                  </div>
                </section>
              ))}

              <nav aria-label={t.lain} className="border-t border-slate-200 pt-8">
                <p className="fs-16 font-bold text-slate-900">{t.lain}</p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {DAFTAR.filter((d) => d.path !== dok.path && !(diToko && d.path === '/payment-policy')).map((d) => (
                    <li key={d.path}>
                      <a
                        href={d.path}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-4 py-2.5 fs-14 font-semibold text-slate-800 ring-1 ring-slate-200 transition-colors hover:bg-brand-soft"
                      >
                        <FileText size={16} aria-hidden className="shrink-0 text-brand-blue" />
                        {d[b]}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
