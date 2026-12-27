'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ChevronRight,
  Gift,
  Users,
  Crown,
  Banknote,
  Flame,
  Undo2,
  ArrowDownLeft,
  Share2,
  Loader2,
  Sparkles,
  Network,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { useFeedback } from '@/components/ui/Feedback';
import { PROFILE_UPDATED_EVENT } from '@/components/settings/ProfileEditView';
import { LeoCoin } from '@/components/coin/LeoCoin';
import { LSQ_NAME, LSQ_RULE, LSQ_SYMBOL, formatLsq } from '@/lib/lsq';
import { hideDigitalPurchases } from '@/lib/storeBuild';
import { TIER_LABEL, tierRank, type PaidTier, type Tier } from '@/lib/paket';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

const noopSubscribe = () => () => {};

// Leosiqra Coin (LSQ) & referral (panel Pengaturan). Semua angka & aturan datang
// dari server (/api/member/coins → rules) — halaman ini tidak menghitung
// saldo sendiri, hanya menampilkan & mengirim permintaan.

export type CoinView = 'referral' | 'koin' | 'koin-riwayat' | 'kawanan';

type LedgerRow = { id: string; amount: number; kind: string; note: string | null; created_at: string };
type Withdrawal = {
  id: string;
  coins: number;
  amount_idr: number;
  method: string;
  status: 'MENUNGGU' | 'DIBAYAR' | 'DITOLAK';
  admin_note: string | null;
  created_at: string;
};
type CoinRules = {
  signup: number;
  refActiveReferrer: number;
  refActiveReferee: number;
  refPro: number;
  streak: number;
  proMonthCost: number;
  withdrawMin: number;
  idrPerCoin: number;
  refWindowDays: number;
  activeMinTx: number;
  activeMinDays: number;
};
export type CoinData = {
  balance: number;
  cashable: number;
  code: string;
  referred: boolean;
  canApplyCode: boolean;
  friends: { total: number; active: number };
  earned: number;
  fromReferralIdr: number;
  history: LedgerRow[];
  withdrawals: Withdrawal[];
  rules: CoinRules;
  // Worker baru; opsional supaya tetap jalan dengan Worker lama saat deploy bergulir.
  tier?: Tier;
  redeem?: { tier: PaidTier; label: string; price: number }[];
  prices?: { key: string; label: string; price: number; per: string }[];
};

const nf = (n: number) => n.toLocaleString('id-ID');
const rp = (n: number) => `Rp ${nf(n)}`;
const DM = { day: 'numeric', month: 'short' } as const;

const KIND: Record<string, { label: string; icon: React.ElementType }> = {
  signup: { label: 'Hadiah selamat datang', icon: Gift },
  ref_active: { label: 'Teman aktif mencatat', icon: Users },
  ref_active_referee: { label: 'Bonus dari kode teman', icon: Gift },
  ref_pro: { label: 'Teman berlangganan', icon: Crown },
  sub_bonus: { label: 'Bonus langganan', icon: Gift },
  sub_bonus_batal: { label: 'Bonus langganan ditarik', icon: Undo2 },
  streak: { label: 'Mencatat 30 hari berturut-turut', icon: Flame },
  redeem_pro: { label: 'Tukar paket', icon: Sparkles },
  withdraw: { label: 'Tarik tunai', icon: Banknote },
  withdraw_refund: { label: 'Tarik tunai dikembalikan', icon: Undo2 },
  app_activation: { label: 'Aktifkan aplikasi', icon: Sparkles },
  app_activation_refund: { label: 'Sisa masa aktif dikembalikan', icon: Undo2 },
  meal_ai: { label: 'Analisis makanan', icon: Sparkles },
  meal_ai_refund: { label: 'Analisis makanan dikembalikan', icon: Undo2 },
  topup: { label: 'Top up LSQ', icon: ArrowDownLeft },
  story_ai: { label: 'Ilustrasi AI Cerita', icon: Sparkles },
  story_ai_refund: { label: 'Ilustrasi AI dikembalikan', icon: Undo2 },
  fit_program: { label: 'Program Olahragaku', icon: Sparkles },
  fit_program_refund: { label: 'Program Olahragaku dikembalikan', icon: Undo2 },
  admin_adjust: { label: 'Penyesuaian admin', icon: Sparkles },
};

// Kartu dompet ala aset kripto (ikon koin + ticker), tapi nilainya tetap: 1 LSQ = Rp1.
// Sengaja tanpa grafik harga / persen naik-turun — LSQ bukan investasi.
export function LsqWalletCard({ balance, action }: { balance: number; action?: React.ReactNode }) {
  const { tr, trBebas } = useTeks();
  return (
    <div className="web-keep relative overflow-hidden rounded-[26px] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 p-5 text-white shadow-lg shadow-indigo-950/20">
      <div className="pointer-events-none absolute -right-10 -top-10 opacity-25">
        <LeoCoin size={150} />
      </div>
      <div className="relative flex items-center gap-3">
        <LeoCoin size={40} />
        <span className="min-w-0 flex-1">
          <span className="block fs-15 font-bold">{LSQ_NAME}</span>
          <span className="block fs-12 text-indigo-200/80">{tr('Mata uang Leosiqra')}</span>
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-1 font-mono fs-12 font-bold tracking-widest text-indigo-100 ring-1 ring-white/15">
          {LSQ_SYMBOL}
        </span>
      </div>
      <p className="relative mt-5 fs-13 text-indigo-200/80">{tr('Saldo')}</p>
      <p className="relative mt-1 flex items-baseline gap-2 font-bold leading-none tracking-tight">
        <span className="fsh-40">{nf(balance)}</span>
        <span className="font-mono fs-16 text-indigo-200">{LSQ_SYMBOL}</span>
      </p>
      <p className="relative mt-2 fs-12 text-indigo-200/70">{trBebas(LSQ_RULE)}</p>
      {action && <div className="relative mt-4">{action}</div>}
    </div>
  );
}

export function CoinIcon({ size = 20 }: { size?: number }) {
  return <LeoCoin size={size} />;
}

// Satu sumber data untuk ketiga tampilan; dimuat ulang sesudah tukar/tarik.
export function useCoins() {
  const { tr } = useTeks();
  const [data, setData] = useState<CoinData | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setData(await cloudflareApi<CoinData>('/api/member/coins'));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Gagal memuat saldo LSQ.'));
    }
  }, [tr]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat data koin sekali saat dibuka
    void load();
  }, [load]);
  return { data, error, reload: load };
}

const Group = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('divide-y divide-slate-200/60 overflow-hidden rounded-[22px] bg-slate-50', className)}>
    {children}
  </div>
);
const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="px-1 pb-2 pt-1 fs-14 text-slate-500">{children}</p>
);

function HistoryList({ rows }: { rows: LedgerRow[] }) {
  const { tr, trBebas, tgl } = useTeks();
  if (!rows.length) return <p className="px-5 py-4 fs-14 text-slate-500">{tr('Belum ada riwayat LSQ.')}</p>;
  return (
    <>
      {rows.map((r) => {
        const k = KIND[r.kind] ?? { label: r.note || LSQ_SYMBOL, icon: ArrowDownLeft };
        const Icon = k.icon;
        return (
          <div key={r.id} className="flex items-center gap-4 px-5 py-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-slate-200">
              <Icon size={18} className="text-slate-600" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate fs-15 font-medium text-slate-900">{trBebas(k.label)}</span>
              <span className="block fs-13 text-slate-500">{tgl(new Date(r.created_at), DM)}</span>
            </span>
            <span
              className={cn(
                'flex items-center gap-1.5 fs-15 font-semibold',
                r.amount > 0 ? 'text-emerald-600' : 'text-slate-700',
              )}
            >
              {r.amount > 0 ? '+' : '−'}
              {nf(Math.abs(r.amount))} <span className="font-mono fs-12 opacity-70">{LSQ_SYMBOL}</span>
            </span>
          </div>
        );
      })}
    </>
  );
}

function Unavailable({ error, onRetry }: { error: string; onRetry: () => void }) {
  const { tr } = useTeks();
  return (
    <div className="space-y-3 rounded-[22px] bg-slate-50 p-5 text-center">
      <p className="fs-14 text-slate-600"><TeksBebas isi={error} /></p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-full bg-white px-4 py-2 fs-14 font-semibold text-slate-800 ring-1 ring-slate-200"
      >
        {tr('Coba lagi')}
      </button>
    </div>
  );
}

function CodeInput({ onApplied }: { onApplied: () => void }) {
  const { tr } = useTeks();
  const { toast } = useFeedback();
  const [chars, setChars] = useState<string[]>(Array(6).fill(''));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const code = chars.join('');

  const setAt = (i: number, raw: string) => {
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    setErr('');
    if (clean.length > 1) {
      // Tempel kode utuh.
      const next = clean.slice(0, 6).split('');
      setChars([...next, ...Array(6 - next.length).fill('')]);
      refs.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    setChars((c) => c.map((v, j) => (j === i ? clean : v)));
    if (clean && i < 5) refs.current[i + 1]?.focus();
  };

  const apply = async () => {
    setBusy(true);
    try {
      await cloudflareApi('/api/member/coins/apply-code', { method: 'POST', json: { code } });
      toast.success(tr('Kode dipakai! Bonus cair setelah kamu aktif mencatat.'));
      onApplied();
    } catch (e) {
      setErr(e instanceof Error ? e.message : tr('Gagal memakai kode.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-[22px] bg-slate-50 p-4">
      <div className="flex justify-center gap-2">
        {chars.map((v, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={v}
            onChange={(e) => setAt(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' && !v && i > 0) refs.current[i - 1]?.focus();
            }}
            maxLength={6}
            aria-label={tr('Karakter kode {a}', { a: i + 1 })}
            autoCapitalize="characters"
            className="h-12 w-11 rounded-xl bg-white text-center fs-18 font-bold uppercase text-slate-900 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-400"
          />
        ))}
      </div>
      <p className={cn('text-center fs-13', err ? 'text-rose-600' : 'text-slate-500')}>
        {err || tr('Kode bisa ditambahkan dalam 30 hari pertama akunmu.')}
      </p>
      <button
        type="button"
        onClick={apply}
        disabled={code.length !== 6 || busy}
        className="w-full rounded-full bg-slate-900 py-3 fs-15 font-bold text-white disabled:bg-slate-200 disabled:text-slate-400"
      >
        {busy ? tr('Memproses…') : tr('Pakai kode')}
      </button>
    </div>
  );
}

function ReferralView({
  coins,
  go,
  openPaket,
}: {
  coins: ReturnType<typeof useCoins>;
  go: (v: CoinView) => void;
  openPaket: () => void;
}) {
  const { tr } = useTeks();
  const { toast } = useFeedback();
  const { data, error, reload } = coins;
  if (!data)
    return error ? (
      <Unavailable error={error} onRetry={reload} />
    ) : (
      <p className="py-10 text-center fs-14 text-slate-400">{tr('Memuat…')}</p>
    );
  const r = data.rules;

  const share = async () => {
    const link = `${window.location.origin}/auth/register?ref=${data.code}`;
    const text = tr(
      'Yuk catat keuangan bareng Leosiqra! Daftar lewat link ini & pakai kode {a} biar dapat bonus Leosiqra Coin (LSQ).',
      { a: data.code },
    );
    try {
      if (navigator.share) await navigator.share({ title: 'Leosiqra', text, url: link });
      else {
        await navigator.clipboard.writeText(`${text} ${link}`);
        toast.success(tr('Link ajakan disalin.'));
      }
    } catch {
      // dibatalkan user — tidak apa-apa
    }
  };

  return (
    <div className="space-y-4">
      <LsqWalletCard
        balance={data.balance}
        action={
          <button
            type="button"
            onClick={openPaket}
            className="flex items-center gap-1 rounded-full bg-white/10 px-4 py-1.5 fs-14 text-white ring-1 ring-white/15 hover:bg-white/20"
          >
            {tr('Lihat paket')} <ChevronRight size={15} />
          </button>
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={share}
          className="flex items-center justify-center gap-2 rounded-full bg-slate-900 py-3.5 fs-15 font-bold text-white"
        >
          <Share2 size={16} /> {tr('Ajak teman')}
        </button>
        <button
          type="button"
          onClick={() => go('koin')}
          className="rounded-full bg-slate-100 py-3.5 fs-15 font-bold text-slate-800 hover:bg-slate-200"
        >
          {tr('Kelola LSQ')}
        </button>
      </div>
      <div className="flex items-center justify-between rounded-[22px] bg-indigo-50 px-5 py-3.5">
        <span className="fs-14 text-indigo-900/70">{tr('Kode kamu')}</span>
        <span className="font-mono fs-18 font-bold tracking-[0.2em] text-indigo-700">{data.code}</span>
      </div>

      <Group>
        <div className="flex items-center gap-3 px-5 py-3.5">
          <CoinIcon size={20} />
          <span className="flex-1 fs-15 text-slate-600">{tr('Hadiah')}</span>
          <span className="fs-15 font-semibold text-slate-900">
            {data.friends.total
              ? tr('{a} teman · {b} aktif', { a: data.friends.total, b: data.friends.active })
              : tr('Belum ada teman')}
          </span>
        </div>
        <div className="grid grid-cols-2 divide-x divide-slate-200/60 py-4 text-center">
          <div>
            <p className="fs-13 text-slate-500">{tr('LSQ didapat')}</p>
            <p className="mt-1 fsh-24 font-bold text-slate-900">{nf(data.earned)}</p>
          </div>
          <div>
            <p className="fs-13 text-slate-500">{tr('Dari referral')}</p>
            <p className="mt-1 fsh-24 font-bold text-slate-900">{formatLsq(data.fromReferralIdr)}</p>
          </div>
        </div>
      </Group>

      <Label>{tr('Cara dapat LSQ')}</Label>
      <Group>
        {[
          [
            tr('Teman pakai kodemu & aktif mencatat'),
            `+${nf(r.refActiveReferrer)}`,
            tr('Aktif = {a} transaksi di {b} hari berbeda. Temanmu dapat +{c}.', {
              a: r.activeMinTx,
              b: r.activeMinDays,
              c: nf(r.refActiveReferee),
            }),
          ],
          [tr('Teman berlangganan'), `+${nf(r.refPro)}`, tr('Sekali per teman.')],
          [tr('Mencatat 30 hari berturut-turut'), `+${nf(r.streak)}`, tr('Maksimal sekali per bulan.')],
        ].map(([t, v, d]) => (
          <div key={t} className="flex items-center gap-4 px-5 py-3.5">
            <span className="min-w-0 flex-1">
              <span className="block fs-15 font-medium text-slate-900">{t}</span>
              <span className="block fs-13 leading-snug text-slate-500">{d}</span>
            </span>
            <span className="flex items-center gap-1.5 fs-15 font-semibold text-emerald-600">
              {v} <span className="font-mono fs-12 opacity-70">{LSQ_SYMBOL}</span>
            </span>
          </div>
        ))}
      </Group>

      <Label>{tr('Riwayat LSQ')}</Label>
      <Group>
        <HistoryList rows={data.history.slice(0, 3)} />
        {data.history.length > 3 && (
          <button
            type="button"
            onClick={() => go('koin-riwayat')}
            className="flex w-full items-center px-5 py-4 text-left fs-15 text-slate-900 hover:bg-slate-100/70"
          >
            <span className="flex-1">{tr('Lihat semua')}</span> <ChevronRight size={18} className="text-slate-400" />
          </button>
        )}
      </Group>

      {data.canApplyCode && (
        <>
          <Label>{tr('Punya kode referral?')}</Label>
          <CodeInput onApplied={reload} />
        </>
      )}

      <Group>
        <button
          type="button"
          onClick={() => go('kawanan')}
          className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-slate-100/70"
        >
          <Network size={20} className="shrink-0 text-slate-600" />
          <span className="min-w-0 flex-1">
            <span className="block fs-16 text-slate-900">{tr('Kawananmu')}</span>
            <span className="block fs-13 text-slate-500">{tr('Lihat siapa saja yang bergabung lewat kodemu')}</span>
          </span>
          <ChevronRight size={18} className="text-slate-400" />
        </button>
      </Group>
    </div>
  );
}

type Team = {
  upline: string | null;
  friends: { name: string; joinedAt: string; status: 'menunggu' | 'aktif' | 'pro' }[];
  secondLevel: number;
  rules: { refActiveReferrer: number; refPro: number; activeMinTx: number; activeMinDays: number };
};

// Kawananmu — jaringan ajakan dalam bentuk "batu singa" bertingkat. Hadiah
// hanya dari teman yang KAMU ajak langsung; tingkat di bawahnya cuma hitungan.
function KawananView() {
  const { tr, tgl } = useTeks();
  const [team, setTeam] = useState<Team | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setTeam(await cloudflareApi<Team>('/api/member/coins/team'));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Gagal memuat kawanan.'));
    }
  }, [tr]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat sekali saat dibuka
    void load();
  }, [load]);
  if (!team)
    return error ? (
      <Unavailable error={error} onRetry={load} />
    ) : (
      <p className="py-10 text-center fs-14 text-slate-400">{tr('Memuat…')}</p>
    );

  const r = team.rules;
  const friendsLabel = team.friends.length
    ? `${team.friends
        .slice(0, 2)
        .map((f) => f.name)
        .join(', ')}${team.friends.length > 2 ? ` +${team.friends.length - 2}` : ''}`
    : tr('Belum ada');
  const tiers = [
    {
      label: tr('Pengajakmu'),
      value: team.upline ?? tr('Kamu bergabung sendiri'),
      cls: 'bg-indigo-500 text-white',
      w: '58%',
    },
    { label: tr('Kamu'), value: tr('Pemimpin kawanan'), cls: 'bg-slate-900 text-white', w: '72%' },
    { label: tr('Teman yang kamu ajak'), value: friendsLabel, cls: 'bg-indigo-200 text-indigo-950', w: '86%' },
    {
      label: tr('Teman dari temanmu'),
      value: team.secondLevel ? tr('{n} orang', { n: team.secondLevel }) : tr('Belum ada'),
      cls: 'bg-indigo-100 text-indigo-900',
      w: '100%',
    },
  ];
  const STATUS = {
    menunggu: { label: tr('Belum aktif'), cls: 'bg-slate-200 text-slate-600' },
    aktif: { label: tr('Aktif'), cls: 'bg-emerald-100 text-emerald-700' },
    pro: { label: 'PRO', cls: 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white' },
  } as const;

  return (
    <div className="space-y-4">
      <Label>
        {tr('Teman yang kamu ajak ·')} {team.friends.length}
      </Label>
      {!team.friends.length && (
        <p className="rounded-[22px] bg-slate-50 px-5 py-4 fs-14 leading-relaxed text-slate-600">
          {tr(
            'Belum ada yang memakai kodemu. Bagikan lewat tombol Ajak teman — temanmu cukup daftar dari tautanmu atau memasukkan kodenya.',
          )}
        </p>
      )}

      <div className="flex flex-col items-center gap-2 rounded-[22px] bg-slate-50 px-4 pb-6 pt-5">
        <p className="fs-17 font-semibold text-slate-900">{tr('Batu Singa')}</p>
        <p className="-mt-1 pb-1 fs-13 text-slate-500">
          {team.friends.length
            ? tr('Kawananmu {a} singa', { a: team.friends.length + team.secondLevel })
            : tr('Kawananmu masih sendiri')}
        </p>
        <span className="fsh-44 leading-none" aria-hidden>
          🦁
        </span>
        {tiers.map((t) => (
          <div
            key={t.label}
            className={cn('flex flex-col items-center justify-center px-6 py-3.5 text-center', t.cls)}
            style={{ width: t.w, clipPath: 'polygon(9% 0, 91% 0, 100% 100%, 0 100%)', borderRadius: 14 }}
          >
            <span className="fs-11 font-semibold uppercase tracking-[0.14em] opacity-70">{t.label}</span>
            <span className="truncate fs-15 font-semibold">{t.value}</span>
          </div>
        ))}
      </div>

      <Label>{tr('Hadiahmu')}</Label>
      <Group>
        <div className="flex items-center gap-4 px-5 py-3.5">
          <span className="min-w-0 flex-1 fs-15 text-slate-900">{tr('Tiap teman aktif mencatat')}</span>
          <span className="flex items-center gap-1.5 fs-15 font-semibold text-emerald-600">
            +{nf(r.refActiveReferrer)} <CoinIcon size={16} />
          </span>
        </div>
        <div className="flex items-center gap-4 px-5 py-3.5">
          <span className="min-w-0 flex-1 fs-15 text-slate-900">{tr('Tiap teman berlangganan')}</span>
          <span className="flex items-center gap-1.5 fs-15 font-semibold text-emerald-600">
            +{nf(r.refPro)} <CoinIcon size={16} />
          </span>
        </div>
      </Group>
      <p className="px-1 fs-13 leading-snug text-slate-500">
        {tr(
          'Hadiah hanya dari teman yang kamu ajak langsung. Teman dianggap aktif setelah mencatat {a} transaksi di {b} hari berbeda.',
          { a: r.activeMinTx, b: r.activeMinDays },
        )}
      </p>

      <Label>{tr('Kawananmu')}</Label>
      <Group>
        {team.friends.length === 0 ? (
          <p className="px-5 py-4 fs-14 text-slate-500">{tr('Belum ada yang bergabung dengan kodemu.')}</p>
        ) : (
          team.friends.map((f, i) => (
            <div key={`${f.name}-${i}`} className="flex items-center gap-4 px-5 py-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 fs-15 font-bold text-indigo-700">
                {f.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate fs-15 font-medium text-slate-900">{f.name}</span>
                <span className="block fs-13 text-slate-500">
                  {tr('Bergabung {t}', { t: tgl(new Date(f.joinedAt), DM) })}
                </span>
              </span>
              <span className={cn('rounded-full px-2.5 py-1 fs-12 font-semibold', STATUS[f.status].cls)}>
                {STATUS[f.status].label}
              </span>
            </div>
          ))
        )}
      </Group>
    </div>
  );
}

function KelolaKoinView({ coins }: { coins: ReturnType<typeof useCoins> }) {
  const { tr, trBebas, tgl } = useTeks();
  const { toast, confirm } = useFeedback();
  const { data, error, reload } = coins;
  const [months, setMonths] = useState(1);
  const [pick, setPick] = useState<PaidTier | null>(null);
  const [busy, setBusy] = useState(false);
  const noPurchase = useSyncExternalStore(noopSubscribe, hideDigitalPurchases, () => false);
  if (!data)
    return error ? (
      <Unavailable error={error} onRetry={reload} />
    ) : (
      <p className="py-10 text-center fs-14 text-slate-400">{tr('Memuat…')}</p>
    );
  const r = data.rules;
  const options = data.redeem?.length
    ? data.redeem
    : [{ tier: 'PRO' as PaidTier, label: 'PRO', price: r.proMonthCost }];
  const current = data.tier ?? 'FREE';
  const chosen =
    options.find((o) => o.tier === pick) ??
    options.find((o) => o.tier === current) ??
    options.find((o) => o.tier === 'PRO') ??
    options[0];
  const cost = chosen.price * months;
  // Server juga menolak: paket di atasnya masih aktif → tunggu habis dulu.
  const lower = tierRank(current) > tierRank(chosen.tier);

  const redeem = async () => {
    const ok = await confirm({
      title: tr('Tukar {a}?', { a: formatLsq(cost) }),
      message:
        current !== 'FREE' && current !== chosen.tier
          ? tr('{a} {b} bulan langsung aktif. Sisa masa {c}-mu dikonversi menurut nilainya.', {
              a: chosen.label,
              b: months,
              c: trBebas(TIER_LABEL[current]),
            })
          : tr('{a} {b} bulan langsung aktif (ditambahkan ke masa aktif sekarang).', { a: chosen.label, b: months }),
      confirmLabel: tr('Tukar'),
    });
    if (!ok) return;
    setBusy(true);
    try {
      await cloudflareApi('/api/member/coins/redeem-pro', {
        method: 'POST',
        json: { months, tier: chosen.tier, price: chosen.price },
      });
      toast.success(tr('{a} {b} bulan aktif!', { a: chosen.label, b: months }));
      window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menukar LSQ.'));
    } finally {
      setBusy(false);
    }
  };

  const STATUS = {
    MENUNGGU: 'bg-amber-100 text-amber-700',
    DIBAYAR: 'bg-emerald-100 text-emerald-700',
    DITOLAK: 'bg-rose-100 text-rose-700',
  } as const;

  return (
    <div className="space-y-4">
      <LsqWalletCard balance={data.balance} />

      <Label>{tr('Tukar jadi langganan')}</Label>
      <div className="space-y-3 rounded-[22px] bg-slate-50 p-4">
        {options.length > 1 && (
          <div role="group" aria-label={tr('Paket')} className="flex rounded-full bg-slate-200/60 p-1">
            {options.map((o) => (
              <button
                key={o.tier}
                type="button"
                onClick={() => setPick(o.tier)}
                aria-pressed={o.tier === chosen.tier}
                className={cn(
                  'flex-1 rounded-full py-2 fs-14 font-bold',
                  o.tier === chosen.tier ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-3 gap-2">
          {[1, 3, 6].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonths(m)}
              className={cn(
                'rounded-2xl px-2 py-3 text-center ring-1',
                months === m ? 'bg-white ring-2 ring-slate-900' : 'bg-white/60 ring-slate-200',
              )}
            >
              <span className="block fs-15 font-bold text-slate-900">{tr('{n} bulan', { n: m })}</span>
              <span className="mt-0.5 flex items-center justify-center gap-1 fs-13 text-slate-500">
                {formatLsq(chosen.price * m)}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={redeem}
          disabled={busy || lower || data.balance < cost}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 fs-15 font-bold text-white disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Crown size={16} />}
          {lower
            ? tr('{a}-mu masih aktif', { a: trBebas(TIER_LABEL[current]) })
            : data.balance < cost
              ? tr('Kurang {a}', { a: formatLsq(cost - data.balance) })
              : tr('Tukar jadi {a} {b} bulan', { a: chosen.label, b: months })}
        </button>
      </div>

      {/* Build Play Store / App Store: pembelian barang digital wajib lewat billing toko → top up
          hanya di web. LSQ yang sudah dimiliki tetap bisa dipakai (lihat src/lib/storeBuild.ts). */}
      {noPurchase ? (
        <p className="rounded-[22px] bg-slate-50 p-4 fs-13 leading-snug text-slate-500">
          {tr('Saldo LSQ bisa dipakai di aplikasi ini. Top up LSQ tidak tersedia di aplikasi.')}
        </p>
      ) : (
        <>
          <Label>{tr('Top up LSQ')}</Label>
          <div className="space-y-3 rounded-[22px] bg-slate-50 p-4">
            <p className="fs-13 leading-snug text-slate-500">
              {tr(
                'Kurs tetap 1 LSQ = Rp1. LSQ hanya dipakai di dalam Leosiqra, tidak bisa dicairkan jadi uang dan tidak bisa dikirim ke akun lain.',
              )}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[10, 25, 50, 100].map((k) => (
                <a
                  key={k}
                  href={`/pembayaran?package=koin-${k}`}
                  className="rounded-2xl bg-white px-3 py-3 text-center ring-1 ring-slate-200 transition-shadow hover:shadow-md"
                >
                  <span className="flex items-center justify-center gap-1 fs-16 font-bold text-slate-900">
                    {nf(k * 1000)} <span className="font-mono fs-12 text-slate-500">{LSQ_SYMBOL}</span>
                  </span>
                  <span className="mt-0.5 block fs-13 text-slate-500">{rp(k * 1000)}</span>
                </a>
              ))}
            </div>
            <p className="fs-12 text-slate-400">
              {tr('Bayar lewat transfer bank / QRIS, LSQ masuk setelah admin memverifikasi.')}
            </p>
          </div>
        </>
      )}

      {data.prices && data.prices.length > 0 && (
        <>
          <Label>{tr('Dipakai untuk')}</Label>
          <Group>
            {data.prices.map((p) => (
              <div key={p.key} className="flex items-center gap-4 px-5 py-3">
                <span className="min-w-0 flex-1 fs-14 text-slate-700">{trBebas(p.label)}</span>
                <span className="shrink-0 fs-14 font-semibold text-slate-900">
                  {formatLsq(p.price)} <span className="font-normal text-slate-400">/ {trBebas(p.per)}</span>
                </span>
              </div>
            ))}
          </Group>
        </>
      )}

      {data.withdrawals.length > 0 && (
        <>
          <Label>{tr('Riwayat tarik tunai (lama)')}</Label>
          <p className="-mt-1 px-1 fs-12 text-slate-400">
            {tr('Penarikan sudah ditutup; pengajuan lama tetap diproses admin.')}
          </p>
          <Group>
            {data.withdrawals.map((w) => (
              <div key={w.id} className="flex items-center gap-4 px-5 py-3.5">
                <Banknote size={20} className="shrink-0 text-slate-500" />
                <span className="min-w-0 flex-1">
                  <span className="block fs-15 font-medium text-slate-900">
                    {rp(w.amount_idr)} · {w.method}
                  </span>
                  <span className="block fs-13 text-slate-500">
                    {tgl(new Date(w.created_at), DM)}
                    {w.admin_note ? ` · ${w.admin_note}` : ''}
                  </span>
                </span>
                <span className={cn('rounded-full px-2.5 py-1 fs-12 font-semibold', STATUS[w.status])}>
                  {w.status === 'MENUNGGU' ? tr('Diproses') : w.status === 'DIBAYAR' ? tr('Dibayar') : tr('Ditolak')}
                </span>
              </div>
            ))}
          </Group>
        </>
      )}
    </div>
  );
}

// Ketiga tampilan berbagi satu pemuatan data supaya pindah tampilan tidak
// memuat ulang; dipasang oleh SettingsPanel.
export function CoinSection({
  view,
  go,
  openPaket,
}: {
  view: CoinView;
  go: (v: CoinView) => void;
  openPaket: () => void;
}) {
  const { tr } = useTeks();
  const coins = useCoins();
  if (view === 'kawanan') return <KawananView />;
  if (view === 'koin') return <KelolaKoinView coins={coins} />;
  if (view === 'koin-riwayat') {
    if (!coins.data)
      return coins.error ? (
        <Unavailable error={coins.error} onRetry={coins.reload} />
      ) : (
        <p className="py-10 text-center fs-14 text-slate-400">{tr('Memuat…')}</p>
      );
    return (
      <Group>
        <HistoryList rows={coins.data.history} />
      </Group>
    );
  }
  return <ReferralView coins={coins} go={go} openPaket={openPaket} />;
}

// Baris ringkas di tampilan Profil: saldo + pintu ke Referral.
export function CoinProfileRows({ go }: { go: (v: CoinView) => void }) {
  const { tr } = useTeks();
  const { data } = useCoins();
  return (
    <Group>
      <button
        type="button"
        onClick={() => go('koin')}
        className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-slate-100/70"
      >
        <span className="min-w-0 flex-1">
          <span className="block fs-16 text-slate-900">{LSQ_NAME}</span>
          <span className="block fs-13 text-slate-500">{tr('Top up, tukar paket, bayar fitur AI')}</span>
        </span>
        <span className="flex items-center gap-1.5 fs-16 font-semibold text-slate-900">
          <CoinIcon size={18} /> {data ? formatLsq(data.balance) : '—'}
        </span>
        <ChevronRight size={18} className="text-slate-400" />
      </button>
      <button
        type="button"
        onClick={() => go('referral')}
        className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-slate-100/70"
      >
        <span className="min-w-0 flex-1">
          <span className="block fs-16 text-slate-900">{tr('Referral')}</span>
          <span className="block fs-13 text-slate-500">{tr('Ajak teman ke Leosiqra')}</span>
        </span>
        <ChevronRight size={18} className="text-slate-400" />
      </button>
    </Group>
  );
}
