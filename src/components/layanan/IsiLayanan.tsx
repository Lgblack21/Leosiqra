'use client';

import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { AlertTriangle, Check, ChevronDown, Copy, Download, Globe, Laptop, type LucideIcon } from 'lucide-react';
import { InstallAnimation } from '@/components/install/InstallAnimation';
import { usePerangkat } from '@/components/install/UnduhAplikasi';
import { isInAppBrowser } from '@/lib/pwaInstall';
import { useDiToko } from '@/lib/useDiToko';
import { useBahasa } from '@/lib/bahasaDepan';
import { BahasaSelalu } from '@/lib/bahasa/teks';
import { ISI_LAYANAN, LAYANAN, TEKS_LAYANAN, type KunciLayanan } from '@/lib/bahasa/layanan';
import { cn } from '@/lib/utils';

const isi = (s: string, a: string) => s.replace('{a}', a);
const diam = () => () => undefined;
const useDalamLain = () => useSyncExternalStore(diam, isInAppBrowser, () => false);

const judulCls = 'fsh-22 font-extrabold leading-tight tracking-[-0.02em] text-brand-navy sm:fsh-28 dark:text-white';
const teksCls = 'fs-15 leading-relaxed text-slate-600 dark:text-slate-300';
const kotakCls = 'rounded-2xl bg-white ring-1 ring-slate-200/80 dark:bg-white/5 dark:ring-white/10';
const tombolCls =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-blue px-6 py-3 fs-15 font-bold text-white transition-colors hover:bg-indigo-700';

function SalinAlamat({ alamat }: { alamat: string }) {
  const t = TEKS_LAYANAN[useBahasa()];
  const [status, setStatus] = useState<'siap' | 'ok' | 'gagal'>('siap');
  const salin = async () => {
    try {
      await navigator.clipboard.writeText(`https://www.${alamat}`);
      setStatus('ok');
    } catch {
      setStatus('gagal');
    }
  };
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="select-all break-all rounded-lg bg-white px-3 py-2 fs-14 font-bold text-slate-900 ring-1 ring-slate-200">{alamat}</span>
      <button type="button" onClick={salin} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand-blue px-4 fs-13 font-bold text-white">
        {status === 'ok' ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />} {status === 'ok' ? t.tersalin : t.salin}
      </button>
      <span role="status" className="fs-13">
        {status === 'gagal' ? t.gagalSalin : ''}
      </span>
    </div>
  );
}

function QrLayanan({ alamat }: { alamat: string }) {
  const t = TEKS_LAYANAN[useBahasa()];
  const [src, setSrc] = useState('');
  useEffect(() => {
    let hidup = true;
    import('qrcode')
      .then((m) => m.default.toDataURL(`https://www.${alamat}`, { width: 320, margin: 1, color: { dark: '#0f172a' } }))
      .then((d) => hidup && setSrc(d))
      .catch(() => undefined);
    return () => {
      hidup = false;
    };
  }, [alamat]);
  return (
    <span className="mt-3 block h-36 w-36 rounded-2xl bg-white p-2 ring-1 ring-slate-200">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={isi(t.altQr, alamat)} className="h-full w-full" />
      )}
    </span>
  );
}

function Catatan({ ikon: Ikon, kuning, children }: { ikon: LucideIcon; kuning?: boolean; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        'flex gap-3 rounded-2xl p-4 fs-14 leading-relaxed ring-1',
        kuning ? 'bg-amber-50 text-amber-900 ring-amber-200' : 'bg-indigo-50 text-indigo-950 ring-indigo-100',
      )}
    >
      <Ikon size={19} aria-hidden className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function IsiLayanan({ kunci, tingkat = 1 }: { kunci: KunciLayanan; tingkat?: 1 | 2 }) {
  const b = useBahasa();
  const id = useId();
  const t = TEKS_LAYANAN[b];
  const info = LAYANAN[kunci];
  const x = ISI_LAYANAN[kunci][b];
  const perangkat = usePerangkat();
  const dalamLain = useDalamLain();
  const diToko = useDiToko();
  const [pilihan, setPilihan] = useState<'android' | 'ios' | null>(null);
  const hp = pilihan ?? (perangkat === 'ios' ? 'ios' : 'android');
  const alamat = `leosiqra.com${info.alamat}`;
  const namaPasang = info.pasang === 'tim' ? 'Tim' : info.nama;
  const bisaLangsung = !dalamLain && (perangkat === 'android' || perangkat === 'ios');
  const H1 = tingkat === 1 ? 'h1' : 'h2';
  const H2 = tingkat === 1 ? 'h2' : 'h3';
  const H3 = tingkat === 1 ? 'h3' : 'h4';
  const keCara = () => document.getElementById(`${id}-cara`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <BahasaSelalu.Provider value={true}>
      <div className="space-y-12 sm:space-y-16" lang={b === 'zh' ? 'zh-Hans' : b}>
        <section className="grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <div className="flex items-center gap-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={info.ikon} alt="" width={64} height={64} className="h-16 w-16 rounded-[18px] shadow-md ring-1 ring-slate-200/70 dark:ring-white/10" />
              <div>
                <H1 className="fsh-28 font-extrabold leading-none tracking-[-0.03em] text-brand-navy sm:fsh-38 dark:text-white">{info.nama}</H1>
                {!diToko && (
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 fs-12 font-bold text-brand-blue dark:bg-white/10 dark:text-blue-200">
                    <Globe size={13} aria-hidden /> {t.versi}
                  </span>
                )}
              </div>
            </div>
            <p className="mt-6 text-balance fs-19 font-bold leading-snug text-brand-navy dark:text-white">{x.slogan}</p>
            <p className={cn(teksCls, 'mt-3 sm:fs-16')}>{x.pembuka}</p>
            {!diToko && (
              <button type="button" onClick={keCara} className={cn(tombolCls, 'mt-6 w-full sm:w-auto')}>
                <Download size={17} aria-hidden /> {t.lihatCara}
              </button>
            )}
          </div>
          <figure>
            <div className="flex justify-center gap-4 overflow-hidden rounded-[28px] bg-[linear-gradient(145deg,#0b3fae_0%,#0865e9_48%,#48a5ff_100%)] px-5 pt-8 sm:gap-6 sm:px-8">
              {info.gambar.map((g, i) => (
                <div key={g} className={cn('w-[44%] max-w-[190px] shrink-0 rounded-t-[22px] bg-[#0b0d13] p-1.5 pb-0', i === 1 && 'mt-10', info.gambar.length === 1 && 'w-[60%] max-w-[230px]')}>
                  <div className={cn('relative overflow-hidden rounded-t-[17px]', i === info.gambar.length - 1 ? 'aspect-[480/860]' : 'h-full')}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g} alt={isi(t.altGambar, info.nama)} width={480} height={1039} className="absolute inset-0 h-full w-full object-cover object-top" />
                  </div>
                </div>
              ))}
            </div>
            <figcaption className="mt-2 text-center fs-12 text-slate-500 dark:text-slate-400">{t.contoh}</figcaption>
          </figure>
        </section>

        {!diToko && (
          <section className="rounded-[24px] bg-amber-50 p-5 ring-1 ring-amber-200 sm:p-7">
            <H2 className="flex items-start gap-2.5 text-balance fs-18 font-extrabold leading-snug text-amber-950 sm:fs-20">
              <Globe size={22} aria-hidden className="mt-0.5 shrink-0 text-amber-600" /> {t.pwaJudul}
            </H2>
            <p className="mt-2.5 fs-15 leading-relaxed text-amber-950/85">{isi(t.pwaIsi, info.nama)}</p>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {t.pwaPoin.map((p) => (
                <li key={p} className="flex items-start gap-2 fs-14 leading-snug text-amber-950">
                  <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-amber-600" /> {p}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <H2 className={judulCls}>{t.buatApa}</H2>
          <ul className="mt-5 space-y-3">
            {x.buat.map((p) => (
              <li key={p} className={cn(teksCls, 'flex items-start gap-3')}>
                <Check size={19} aria-hidden className="mt-0.5 shrink-0 text-brand-blue dark:text-blue-300" /> {p}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <H2 className={judulCls}>{t.isinya}</H2>
          <dl className={cn(kotakCls, 'mt-5 grid grid-cols-1 gap-x-10 px-5 sm:grid-cols-2 sm:px-7 sm:py-2')}>
            {x.fitur.map((f) => (
              <div key={f.judul} className="border-b border-slate-100 py-4 last:border-0 sm:[&:nth-last-child(2)]:border-0 dark:border-white/10">
                <dt className="fs-16 font-bold text-brand-navy dark:text-white">{f.judul}</dt>
                <dd className={cn(teksCls, 'mt-1 fs-14')}>{f.isi}</dd>
              </div>
            ))}
          </dl>
        </section>

        {x.cara && (
          <section>
            <H2 className={judulCls}>{t.caraPakai}</H2>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {x.cara.map((c) => (
                <div key={c.judul} className={cn(kotakCls, 'p-5')}>
                  <H3 className="fs-16 font-bold text-brand-navy dark:text-white">{c.judul}</H3>
                  <p className={cn(teksCls, 'mt-1.5 fs-14')}>{c.isi}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {!diToko && (
          <section id={`${id}-cara`} className="scroll-mt-24 rounded-[28px] bg-white p-5 ring-1 ring-slate-200/80 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <H2 className="fsh-22 font-extrabold leading-tight tracking-[-0.02em] text-brand-navy sm:fsh-28">{t.caraPasang}</H2>
                <p className="mt-1.5 max-w-md fs-14 leading-relaxed text-slate-600">{t.caraSub}</p>
              </div>
              <div role="group" aria-label={t.caraPasang} className="inline-flex shrink-0 self-start rounded-xl bg-brand-soft p-1">
                {(['android', 'ios'] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={hp === o}
                    onClick={() => setPilihan(o)}
                    className={cn('min-h-11 rounded-lg px-5 fs-14 font-bold transition-colors', hp === o ? 'bg-white text-brand-blue shadow-sm' : 'text-slate-600')}
                  >
                    {o === 'ios' ? 'iPhone' : 'Android'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              {perangkat === 'aplikasi' ? (
                <Catatan ikon={Globe}>
                  {t.dariApp}
                  <SalinAlamat alamat={alamat} />
                </Catatan>
              ) : dalamLain ? (
                <Catatan ikon={AlertTriangle} kuning>
                  {t.dalamLain.replace('{b}', perangkat === 'ios' ? 'Safari' : 'Chrome')}
                  <SalinAlamat alamat={alamat} />
                </Catatan>
              ) : perangkat === 'desktop' ? (
                <Catatan ikon={Laptop}>
                  {t.komputer}
                  <QrLayanan alamat={alamat} />
                </Catatan>
              ) : null}
            </div>

            <div className="mt-7 flex justify-center">
              <InstallAnimation key={`${kunci}-${hp}`} platform={hp} app={info.pasang} />
            </div>

            {bisaLangsung && (
              <a href={`${info.alamat}?install=1`} className={cn(tombolCls, 'mt-7 w-full')}>
                <Download size={17} aria-hidden /> {isi(t.pasang, namaPasang)}
              </a>
            )}
            <p className="mt-5 fs-14 leading-relaxed text-slate-600">{x.catatanPasang}</p>
          </section>
        )}

        <section>
          <H2 className={judulCls}>{t.tanya}</H2>
          <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-white/10 dark:border-white/10">
            {x.tanya.map((q) => (
              <details key={q.judul} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3.5 fs-16 font-bold text-brand-navy dark:text-white [&::-webkit-details-marker]:hidden">
                  {q.judul}
                  <ChevronDown size={20} aria-hidden className="shrink-0 text-brand-blue transition-transform group-open:rotate-180 dark:text-blue-300" />
                </summary>
                <p className={cn(teksCls, 'pb-5 pr-8')}>{q.isi}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </BahasaSelalu.Provider>
  );
}
