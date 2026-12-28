'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BellRing,
  Camera,
  ChevronRight,
  Coins,
  Cookie,
  CreditCard,
  Download,
  FileText,
  HeartPulse,
  LifeBuoy,
  Loader2,
  Mail,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Undo2,
  UserX,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { analyticsEnabled, setAnalyticsEnabled } from '@/lib/analyticsPref';
import { useNotifBank } from '@/lib/notifBank';
import { hideDigitalPurchases } from '@/lib/storeBuild';
import { useTeks } from '@/lib/bahasa/teks';
import { useFeedback } from '@/components/ui/Feedback';
import type { JenisIzin, StatusIzin } from '@/lib/persetujuan';
import { useTeksPrivasi, type KunciPrivasi } from '@/lib/legal/teksPrivasi';

type Riwayat = { notif: number; email: number; ai: number };
type StatusEmail = { alamat: string | null; terakhir: string | null };

const DOKUMEN: { href: string; teks: KunciPrivasi; icon: React.ElementType }[] = [
  { href: '/privacy', teks: 'dPrivasi', icon: ShieldCheck },
  { href: '/terms', teks: 'dSyarat', icon: FileText },
  { href: '/cookies', teks: 'dCookie', icon: Cookie },
  { href: '/payment-policy', teks: 'dBayar', icon: CreditCard },
  { href: '/refund-policy', teks: 'dRefund', icon: Undo2 },
  { href: '/lsq-policy', teks: 'dLsq', icon: Coins },
  { href: '/delete-account', teks: 'dHapus', icon: UserX },
  { href: '/contact', teks: 'dKontak', icon: LifeBuoy },
];

/** Pusat Privasi & Keamanan: izin, sumber otomatis, data, dan dokumen. Dipakai Pengaturan web dan /app/privasi. */
export function PusatPrivasi({
  bukaSumber,
  bukaIzinPerangkat,
  bukaEkspor,
  bukaReset,
}: {
  bukaSumber: () => void;
  bukaIzinPerangkat?: () => void;
  bukaEkspor: () => void;
  bukaReset?: () => void;
}) {
  const tp = useTeksPrivasi();
  const { tr, trBebas, tgl } = useTeks();
  const { toast, confirm } = useFeedback();
  const { status: notif, paket } = useNotifBank();
  const [izin, setIzin] = useState<StatusIzin | null>(null);
  const [riwayat, setRiwayat] = useState<Riwayat | null>(null);
  const [email, setEmail] = useState<StatusEmail | null>(null);
  const [statistik, setStatistik] = useState(true);
  const [sibuk, setSibuk] = useState('');

  const muat = useCallback(async () => {
    const [i, r, e] = await Promise.allSettled([
      cloudflareApi<{ izin: StatusIzin }>('/api/member/izin'),
      cloudflareApi<Riwayat>('/api/member/privasi/riwayat'),
      cloudflareApi<StatusEmail>('/api/member/inbox/email'),
    ]);
    if (i.status === 'fulfilled') setIzin(i.value.izin);
    if (r.status === 'fulfilled') setRiwayat(r.value);
    if (e.status === 'fulfilled') setEmail(e.value);
  }, []);
  useEffect(() => {
    setStatistik(analyticsEnabled());
    void muat();
  }, [muat]);

  const kerjakan = async (nama: string, fn: () => Promise<void>) => {
    setSibuk(nama);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? trBebas(e.message) : tp('gagal'));
    } finally {
      setSibuk('');
    }
  };
  const ubahIzin = async (jenis: JenisIzin, setuju: boolean) => {
    if (
      jenis === 'kesehatan' &&
      !setuju &&
      !(await confirm({ title: tp('cabutSehatJudul'), message: tp('cabutSehatIsi'), confirmLabel: tp('cabutSehatYa'), danger: true }))
    )
      return;
    await kerjakan(jenis, async () => {
      setIzin((await cloudflareApi<{ izin: StatusIzin }>('/api/member/izin', { method: 'POST', json: { jenis, setuju } })).izin);
    });
  };
  const hapusRiwayat = async (jenis: keyof Riwayat, n: number) => {
    if (!(await confirm({ title: tp('hapusTanya'), message: tp('hapusIsi', { n }), confirmLabel: tp('hapus'), danger: true }))) return;
    await kerjakan(jenis, async () => {
      await cloudflareApi(`/api/member/privasi/riwayat?jenis=${jenis}`, { method: 'DELETE' });
      setRiwayat((r) => (r ? { ...r, [jenis]: 0 } : r));
      toast.success(tp('terhapus'));
    });
  };

  const notifAktif = Boolean(notif?.diizinkan && paket.length);
  const ketNotif = !notif
    ? tp('notifAndroid')
    : notifAktif
      ? tp('notifAktif', { n: paket.length })
      : paket.length
        ? tp('notifDicabut')
        : tp('notifMati');
  const ketEmail = !email ? '…' : email.terakhir ? tp('emailAktif') : email.alamat ? tp('emailMenunggu') : tp('emailMati');
  const sejak = (j: JenisIzin) =>
    izin?.[j].setuju && izin[j].pada
      ? tp('sejak', { t: tgl(new Date(izin[j].pada), { day: 'numeric', month: 'short', year: 'numeric' }) })
      : izin
        ? tp('belum')
        : '';

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4 rounded-[24px] bg-slate-900 p-5 text-white">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10">
          <ShieldCheck size={22} aria-hidden />
        </span>
        <div>
          <h2 className="fs-16 font-bold text-white">{tp('pusat')}</h2>
          <p className="mt-0.5 fs-13 leading-relaxed text-slate-300">{tp('pusatDesk')}</p>
        </div>
      </div>

      <Bagian judul={tp('izin')}>
        <Sakelar
          icon={Sparkles}
          judul={tp('aiToggle')}
          desk={tp('aiToggleDesk')}
          status={sejak('ai')}
          nyala={izin?.ai.setuju ?? false}
          tunggu={!izin || sibuk === 'ai'}
          ubah={(v) => void ubahIzin('ai', v)}
        />
        <Sakelar
          icon={HeartPulse}
          judul={tp('sehatToggle')}
          desk={tp('sehatToggleDesk')}
          status={sejak('kesehatan')}
          nyala={izin?.kesehatan.setuju ?? false}
          tunggu={!izin || sibuk === 'kesehatan'}
          ubah={(v) => void ubahIzin('kesehatan', v)}
        />
        <Sakelar
          icon={Activity}
          judul={tr('Statistik pemakaian')}
          desk={tr(
            'Hitungan kunjungan halaman tanpa cookie (Cloudflare) untuk memperbaiki Leosiqra. Tidak pernah berisi data keuanganmu. Berlaku di perangkat ini.',
          )}
          nyala={statistik}
          ubah={(v) => {
            setAnalyticsEnabled(v);
            setStatistik(v);
          }}
        />
      </Bagian>

      <Bagian judul={tp('sumber')}>
        <Baris icon={BellRing} judul={tp('notif')} desk={ketNotif} hijau={notifAktif} onClick={bukaSumber} />
        <Baris icon={Mail} judul={tp('email')} desk={ketEmail} hijau={Boolean(email?.terakhir)} onClick={bukaSumber} />
        {bukaIzinPerangkat && (
          <Baris icon={Camera} judul={tp('perangkat')} desk={tp('perangkatDesk')} onClick={bukaIzinPerangkat} />
        )}
      </Bagian>

      <Bagian judul={tp('data')}>
        <Baris icon={Download} judul={tp('ekspor')} desk={tp('eksporDesk')} onClick={bukaEkspor} />
        <div className="px-4 py-3.5">
          <p className="fs-16 font-semibold text-slate-900">{tp('riwayat')}</p>
          <p className="fs-13 leading-snug text-slate-500">{tp('riwayatDesk')}</p>
          <ul className="mt-2">
            {(
              [
                ['notif', 'rNotif'],
                ['email', 'rEmail'],
                ['ai', 'rAi'],
              ] as const
            ).map(([jenis, label]) => {
              const n = riwayat?.[jenis] ?? 0;
              return (
                <li key={jenis} className="flex min-h-11 items-center gap-3">
                  <span className="min-w-0 flex-1 fs-14 text-slate-700">{tp(label)}</span>
                  {!riwayat ? (
                    <Loader2 size={15} className="animate-spin text-slate-400" />
                  ) : n === 0 ? (
                    <span className="px-3 fs-13 text-slate-500">{tp('kosong')}</span>
                  ) : (
                    <button
                      type="button"
                      disabled={sibuk === jenis}
                      onClick={() => void hapusRiwayat(jenis, n)}
                      aria-label={`${tp('hapus')}: ${tp(label)}`}
                      className="min-h-9 rounded-full bg-white px-3.5 fs-13 font-semibold text-rose-600 ring-1 ring-slate-200 disabled:opacity-50"
                    >
                      {tp('hapus')} ({n})
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        {bukaReset && <Baris icon={RotateCcw} judul={tp('reset')} desk={tp('resetDesk')} onClick={bukaReset} />}
      </Bagian>

      <DaftarDokumen judul />
    </div>
  );
}

/** Semua dokumen legal. Aplikasi dari toko tidak menampilkan cara bayar di luar toko. */
export function DaftarDokumen({ judul }: { judul?: boolean }) {
  const tp = useTeksPrivasi();
  const [diToko] = useState(hideDigitalPurchases);
  return (
    <Bagian judul={judul ? tp('dokumen') : undefined}>
      {DOKUMEN.filter((d) => !diToko || d.href !== '/payment-policy').map((d) => (
        <Baris key={d.href} icon={d.icon} judul={tp(d.teks)} href={d.href} />
      ))}
    </Bagian>
  );
}

function Bagian({ judul, children }: { judul?: string; children: React.ReactNode }) {
  return (
    <section>
      {judul && <h3 className="mb-2 px-1 fs-14 text-slate-500">{judul}</h3>}
      <div className="divide-y divide-slate-200/60 overflow-hidden rounded-[22px] bg-slate-50 ring-1 ring-slate-200/50">{children}</div>
    </section>
  );
}

const Ikon = ({ icon: Icon }: { icon: React.ElementType }) => (
  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white text-slate-600 ring-1 ring-slate-200/80">
    <Icon size={19} strokeWidth={1.9} aria-hidden />
  </span>
);

function Baris({
  icon,
  judul,
  desk,
  hijau,
  href,
  onClick,
}: {
  icon: React.ElementType;
  judul: string;
  desk?: string;
  hijau?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const isi = (
    <>
      <Ikon icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block fs-16 font-semibold text-slate-900">{judul}</span>
        {desk && (
          <span className={cn('block fs-13 leading-snug', hijau ? 'font-medium text-emerald-700' : 'text-slate-500')}>{desk}</span>
        )}
      </span>
      <ChevronRight size={18} className="shrink-0 text-slate-400" aria-hidden />
    </>
  );
  const kelas = 'flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-slate-100/70';
  return href ? (
    <a href={href} className={kelas}>
      {isi}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={kelas}>
      {isi}
    </button>
  );
}

function Sakelar({
  icon,
  judul,
  desk,
  status,
  nyala,
  tunggu,
  ubah,
}: {
  icon: React.ElementType;
  judul: string;
  desk: string;
  status?: string;
  nyala: boolean;
  tunggu?: boolean;
  ubah: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={nyala}
      aria-busy={tunggu}
      disabled={tunggu}
      onClick={() => ubah(!nyala)}
      className="flex w-full items-start gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-slate-100/70 disabled:opacity-70"
    >
      <Ikon icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block fs-16 font-semibold text-slate-900">{judul}</span>
        <span className="block fs-13 leading-snug text-slate-500">{desk}</span>
        {status && <span className={cn('mt-1 block fs-12 font-medium', nyala ? 'text-emerald-700' : 'text-slate-500')}>{status}</span>}
      </span>
      <span className={cn('relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors', nyala ? 'bg-emerald-500' : 'bg-slate-300')}>
        <span
          className={cn('absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform', nyala && 'translate-x-5')}
        />
      </span>
    </button>
  );
}
