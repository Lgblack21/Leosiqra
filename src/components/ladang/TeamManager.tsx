'use client';

import { useCallback, useEffect, useState } from 'react';
import { Camera, Check, ChevronRight, Copy, HandCoins, IdCard, KeyRound, Loader2, Plus, Power, ShieldCheck, Store, Trash2, Users, Wand2 } from 'lucide-react';
import {
  teamService,
  type KasOption,
  type TeamList,
  type TeamMember,
  STAFF_USERNAME_RE,
  normStaffUsername,
} from '@/lib/services/staffService';
import { fotoKeBase64 } from '@/lib/fotoKecil';
import { KartuView } from '@/components/usahaku/AnggotaView';
import { PanelUtama, panelCls } from '@/components/usahaku/PinjamanUi';
import { UsahaSheet } from '@/components/usahaku/UsahaSheet';
import { accountService } from '@/lib/services/accountService';
import { isCreditAccountType } from '@/lib/creditCard';
import type { Shop } from '@/lib/services/shopService';
import { cn } from '@/lib/utils';
import { TIER_LABEL, TIER_LIMITS, tierOfUser } from '@/lib/paket';
import { fieldCls, labelCls } from './UsahaView';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

// Akun tim hanya membuka usaha terpilih; uang masuk ke kas usaha yang ditentukan pemilik (per toko), tanpa akses
// keuangan lain. Jabatan: Kasir (kasir toko) atau Penagih (Tagihan hari ini usaha pinjaman). Foto + kartu staf (0049).
const JABATAN = [
  {
    id: 'kasir',
    label: 'Kasir',
    icon: Store,
    tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    ket: 'Untuk toko. Catat penjualan, biaya, dan stok toko yang dipilih. Usaha pinjaman tidak tampil.',
  },
  {
    id: 'petugas',
    label: 'Petugas',
    icon: Users,
    tone: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    // Sejak 2026-11-28 Petugas boleh mencairkan pinjaman (staffLoanAllowed di Worker) — jangan ditulis "khusus pemilik".
    ket: 'Untuk usaha pinjaman. Daftarkan anggota (termasuk foto & KTP), cairkan pinjaman dari kas yang kamu tentukan, dan terima angsuran. Hapus, geser jadwal, ubah jaminan, kas, dan laporan tetap khusus kamu.',
  },
  {
    id: 'penagih',
    label: 'Penagih',
    icon: HandCoins,
    tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200',
    ket: 'Untuk usaha pinjaman. Hanya melihat tagihan dan menerima angsuran, tanpa KTP, alamat, atau jaminan.',
  },
] as const;
const jabatanOf = (r: string) => JABATAN.find((j) => j.id === r) ?? JABATAN[0];
const jabatanLabel = (r: string) => jabatanOf(r).label;
const chip = 'inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 fs-11 font-bold';

function FotoStaf({ m, className }: { m: TeamMember; className?: string }) {
  const { tr } = useTeks();
  if (m.has_photo)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- foto staf privat lewat endpoint berlogin
      <img src={teamService.photoUrl(m)} alt={tr('Foto {a}', { a: m.name })} className={cn('shrink-0 rounded-full object-cover', className)} />
    );
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center rounded-full fs-14 font-extrabold', jabatanOf(m.role).tone, className)}>
      {m.name.slice(0, 2).toUpperCase()}
    </span>
  );
}

/** Pilihan kas usaha per toko yang dipilih. Toko tanpa buku usaha → pakai rekening pribadi (di bawahnya). */
function KasPicker({
  shops,
  shopIds,
  options,
  value,
  onChange,
}: {
  shops: Shop[];
  shopIds: string[];
  options: KasOption[];
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const { tr } = useTeks();
  const withKas = shopIds.filter((sid) => options.some((o) => o.shop_id === sid));
  if (!withKas.length) return null;
  return (
    <div className="space-y-2">
      <span className={labelCls}>{tr('Uang yang dicatat masuk ke kas usaha')}</span>
      {withKas.map((sid) => {
        const opts = options.filter((o) => o.shop_id === sid);
        return (
          <label key={sid} className="flex items-center gap-2">
            <span className="w-28 shrink-0 fs-12 font-semibold text-slate-600 dark:text-slate-300">
              {shops.find((s) => s.id === sid)?.name}
            </span>
            <select
              value={
                opts.some((o) => o.id === value[sid])
                  ? value[sid]
                  : ((opts.find((o) => o.is_default) ?? opts[0])?.id ?? '')
              }
              onChange={(e) => onChange({ ...value, [sid]: e.target.value })}
              className={cn(fieldCls, 'py-2 fs-13')}
            >
              {opts.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                  {o.is_default ? ` (${tr('kas utama')})` : ''}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}
/** Peta kas yang valid untuk toko terpilih (default: kas utama) — kas yang sudah diarsip diganti, toko lain dibuang. */
const kasFor = (shopIds: string[], options: KasOption[], v: Record<string, string>) => {
  const out: Record<string, string> = {};
  for (const sid of shopIds) {
    const opts = options.filter((o) => o.shop_id === sid);
    const pick = opts.find((o) => o.id === v[sid]) ?? opts.find((o) => o.is_default) ?? opts[0];
    if (pick) out[sid] = pick.id;
  }
  return out;
};
const perluRekening = (shopIds: string[], options: KasOption[], extras: boolean) =>
  !extras || shopIds.some((sid) => !options.some((o) => o.shop_id === sid));
function JabatanPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { tr } = useTeks();
  return (
    <div role="radiogroup" aria-label={tr('Jabatan')}>
      <span className={labelCls}>{tr('Jabatan')}</span>
      <div className="space-y-2">
        {JABATAN.map((j) => {
          const on = value === j.id;
          return (
            <button
              key={j.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(j.id)}
              className={cn(
                'flex w-full items-start gap-3 rounded-2xl p-3 text-left',
                on ? 'bg-emerald-50 ring-2 ring-emerald-600 dark:bg-emerald-500/10' : 'ring-1 ring-slate-200 hover:bg-slate-50 dark:ring-slate-700 dark:hover:bg-slate-800/60',
              )}
            >
              <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', j.tone)}>
                <j.icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block fs-14 font-extrabold text-slate-900 dark:text-white">{tr(j.label)}</span>
                <span className="block fs-12 leading-snug text-slate-600 dark:text-slate-300">{tr(j.ket)}</span>
              </span>
              <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', on ? 'bg-emerald-600 text-white' : 'ring-2 ring-inset ring-slate-300 dark:ring-slate-600')}>
                {on && <Check size={13} strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 12) || 'toko';
const genPassword = () => {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => a[b % a.length]).join('');
};
const ago = (iso: string | null, { b, tr, tgl }: AlatTeks) => {
  if (!iso) return tr('belum pernah masuk');
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 60
    ? tr('masuk {n} menit lalu', { n: Math.max(1, m) })
    : m < 1440
      ? tr('masuk {n} jam lalu', { n: Math.round(m / 60) })
      : tr('masuk {t}', {
          t:
            b === 'id'
              ? new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'medium' })
              : tgl(new Date(iso), { dateStyle: 'medium' }),
        });
};

// Halaman Tim (Usahaku › Tim). shopId = dibuka dari dalam satu usaha: anggota usaha itu tampil lebih dulu.
export function TeamManager({
  variant,
  shops,
  shopId,
  onToast,
}: {
  variant: 'web' | 'app';
  shops: Shop[];
  shopId?: string;
  onToast: (m: string) => void;
}) {
  const teks = useTeks();
  const { tr, trBebas } = teks;
  const [data, setData] = useState<TeamList | null>(null);
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState<{ id: string; name: string }[]>([]);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(
    () =>
      teamService
        .list()
        .then((r) => {
          setData(r);
          setError('');
        })
        .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat tim.')),
    [],
  );
  useEffect(() => {
    void load();
    accountService
      .getUserAccounts('')
      .then((list) =>
        setAccounts(
          list
            .filter((a) => a.id && !isCreditAccountType(a.type) && (a.currency || 'IDR') === 'IDR')
            .map((a) => ({ id: String(a.id), name: a.name })),
        ),
      )
      .catch(() => undefined);
  }, [load]);

  const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? tr('(usaha dihapus)');
  const accName = (id: string | null) => accounts.find((a) => a.id === id)?.name ?? '—';
  const loginUrl = typeof window !== 'undefined' ? `${window.location.origin}/tim` : 'https://www.leosiqra.com/tim';

  if (error && !data)
    return (
      <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-3 fs-13 font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
        {trBebas(error)}
      </p>
    );
  if (!data) return <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />;
  const aktif = data.items.filter((m) => !m.disabled).length;
  const full = data.items.length >= data.limit;
  const kasOptions = data.kas_options ?? [];
  const extras = Boolean(data.extras);
  const tujuan = (m: TeamMember) =>
    m.shop_ids
      .map((sid) => {
        const k = kasOptions.find((o) => o.id === m.kas?.[sid]) ?? kasOptions.find((o) => o.shop_id === sid);
        return { sid, usaha: shopName(sid), kas: k ? k.name : accName(m.account_id) };
      });
  const kelompok = shopId
    ? [
        { judul: tr('Di {a}', { a: shopName(shopId) }), list: data.items.filter((m) => m.shop_ids.includes(shopId)) },
        { judul: tr('Di usaha lain'), list: data.items.filter((m) => !m.shop_ids.includes(shopId)) },
      ].filter((g) => g.list.length)
    : [{ judul: tr('Anggota tim'), list: data.items }];
  const edited = data.items.find((m) => m.id === editing);
  const tutup = () => {
    setEditing(null);
    setAdding(false);
    setError('');
    void load();
  };

  return (
    <div className="space-y-4">
      <PanelUtama className="p-5 pb-6 md:flex md:items-center md:justify-between md:gap-6 md:p-6">
        <div>
          <p className="fs-13 font-semibold text-white/75">{tr('Akun tim aktif')}</p>
          <p className="mt-0.5 fsh-32 font-extrabold leading-tight tracking-tight tabular-nums">{aktif === 1 ? tr('1 orang') : tr('{n} orang', { n: aktif })}</p>
          <p className="fs-13 text-white/75">
            {tr('{n} dari {m} akun paket {a} terpakai', { n: data.items.length, m: data.limit, a: TIER_LABEL[tierOfUser(data)] })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setAdding(true);
          }}
          disabled={full || !shops.length}
          className="mt-4 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#fff] px-5 fs-14 font-bold text-[#0f2a5c] hover:bg-white/90 disabled:opacity-40 md:mt-0 md:w-auto"
        >
          <Plus size={17} /> {tr('Tambah anggota tim')}
        </button>
      </PanelUtama>
      {full && (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 fs-13 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
          {tr('Batas paket {a}: {n} akun tim.', { a: TIER_LABEL[tierOfUser(data)], n: data.limit })}
          {data.limit < TIER_LIMITS.MAX.staff
            ? ` ${tr('Paket di atasnya bisa sampai {n}.', { n: data.limit < TIER_LIMITS.PRO.staff ? TIER_LIMITS.PRO.staff : TIER_LIMITS.MAX.staff })}`
            : ''}
        </p>
      )}
      {error && !edited && !adding && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
          {trBebas(error)}
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          {data.items.length === 0 && (
            <div className={cn(panelCls, 'p-6 text-center md:p-8')}>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                <Users size={26} />
              </span>
              <p className="mt-3 fs-16 font-extrabold text-slate-900 dark:text-white">{tr('Belum ada anggota tim')}</p>
              <p className="mx-auto mt-1 max-w-sm fs-13 text-slate-500 dark:text-slate-400">
                {tr('Buatkan akun untuk orang yang membantu jaga kasir atau menagih. Mereka masuk dengan username dan sandi dari kamu.')}
              </p>
            </div>
          )}
          {data.items.length > 0 &&
            kelompok.map((g) => (
              <section key={g.judul} className={cn(panelCls, 'overflow-hidden')}>
                <h2 className="px-4 pt-4 fs-15 font-extrabold text-slate-900 md:px-5 dark:text-white">{g.judul}</h2>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {g.list.map((m) => {
                    const j = jabatanOf(m.role);
                    return (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setEditing(m.id);
                          }}
                          aria-label={tr('Atur {a}', { a: m.name })}
                          className="flex w-full items-center gap-3.5 px-4 py-4 text-left hover:bg-slate-50 md:px-5 dark:hover:bg-slate-800/50"
                        >
                          <FotoStaf m={m} className={cn('h-12 w-12', m.disabled && 'opacity-50 grayscale')} />
                          <span className="min-w-0 flex-1 md:grid md:grid-cols-2 md:items-center md:gap-4">
                            <span className="block min-w-0">
                              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="max-w-full truncate fs-15 font-extrabold text-slate-900 dark:text-white">{m.name}</span>
                                <span className={cn(chip, j.tone)}>
                                  <j.icon size={12} /> {tr(j.label)}
                                </span>
                                {m.disabled && <span className={cn(chip, 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200')}>{tr('Nonaktif')}</span>}
                              </span>
                              <span className="block break-words fs-12 text-slate-500 dark:text-slate-400">
                                {m.username}
                                {m.staff_no ? ` · ${m.staff_no}` : ''}
                              </span>
                            </span>
                            <span className="mt-1 block min-w-0 fs-12 leading-snug text-slate-500 md:mt-0 dark:text-slate-400">
                              {tujuan(m).map((t) => (
                                <span key={t.sid} className="block">
                                  <b className="font-semibold text-slate-700 dark:text-slate-200">{t.usaha}</b>
                                  {tr(', uang masuk ke {a}', { a: t.kas })}
                                </span>
                              ))}
                              <span className="block">{ago(m.last_login_at, teks)}</span>
                            </span>
                          </span>
                          <ChevronRight size={18} className="shrink-0 text-slate-400" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
        </div>

        <aside className={cn(panelCls, 'divide-y divide-slate-100 px-4 md:px-5 dark:divide-slate-800')}>
          <div className="py-4">
            <h2 className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Cara mereka masuk')}</h2>
            <p className="mt-1 fs-13 leading-snug text-slate-600 dark:text-slate-300">{tr('Buka alamat ini, lalu isi username dan sandi dari kamu. Bisa juga dari halaman login biasa.')}</p>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-100 py-1 pl-3 pr-1 dark:bg-slate-800">
              <span className="min-w-0 flex-1 truncate fs-13 font-bold text-slate-900 dark:text-white">{loginUrl.replace(/^https?:\/\//, '')}</span>
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard.writeText(loginUrl).then(
                    () => onToast('Alamat login tim tersalin.'),
                    () => onToast('Tidak bisa menyalin otomatis.'),
                  )
                }
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 fs-12 font-bold text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200"
              >
                <Copy size={13} /> {tr('Salin')}
              </button>
            </div>
          </div>
          <div className="py-4">
            <h2 className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Yang bisa mereka lakukan')}</h2>
            <ul className="mt-3 space-y-3">
              {JABATAN.map((j) => (
                <li key={j.id} className="flex items-start gap-3">
                  <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', j.tone)}>
                    <j.icon size={17} />
                  </span>
                  <span className="fs-12 leading-snug text-slate-600 dark:text-slate-300">
                    <b className="block fs-13 text-slate-900 dark:text-white">{tr(j.label)}</b>
                    {tr(j.ket)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="flex items-start gap-3 py-4 fs-12 leading-snug text-slate-600 dark:text-slate-300">
            <ShieldCheck size={18} className="shrink-0 text-emerald-600 dark:text-emerald-300" />
            <span>
              {tr('Mereka tidak melihat saldo, rekening, atau keuanganmu yang lain. Uang yang mereka catat masuk ke kas yang kamu tentukan dan tertulis “oleh <nama>”.')}
            </span>
          </p>
        </aside>
      </div>

      <UsahaSheet variant={variant} open={Boolean(edited) || adding} onClose={tutup} title={edited ? edited.name : tr('Anggota tim baru')} wide>
        {error && (
          <p role="alert" className="mb-3 rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
            {trBebas(error)}
          </p>
        )}
        {edited ? (
          <MemberEdit
            key={edited.id}
            m={edited}
            shops={shops}
            accounts={accounts}
            kasOptions={kasOptions}
            extras={extras}
            onDone={(msg) => {
              tutup();
              onToast(msg);
            }}
            onRefresh={(msg) => {
              onToast(msg);
              void load();
            }}
            onError={setError}
          />
        ) : adding ? (
          <MemberForm shops={shops} shopId={shopId} accounts={accounts} kasOptions={kasOptions} extras={extras} loginUrl={loginUrl} onToast={onToast} onDone={tutup} onCancel={tutup} />
        ) : null}
      </UsahaSheet>
    </div>
  );
}

function ShopPicker({ shops, value, onChange }: { shops: Shop[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {shops.map((s) => {
        const on = value.includes(s.id);
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onChange(on ? value.filter((x) => x !== s.id) : [...value, s.id])}
            aria-pressed={on}
            className={cn(
              'flex h-10 items-center gap-1.5 rounded-xl px-3 fs-13 font-bold',
              on ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
            )}
          >
            {on && <Check size={12} />}
            {s.emoji} {s.name}
          </button>
        );
      })}
    </div>
  );
}

function MemberForm({
  shops,
  shopId,
  accounts,
  kasOptions,
  extras,
  loginUrl,
  onToast,
  onDone,
  onCancel,
}: {
  shops: Shop[];
  shopId?: string;
  accounts: { id: string; name: string }[];
  kasOptions: KasOption[];
  extras: boolean;
  loginUrl: string;
  onToast: (m: string) => void;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { tr, trBebas } = useTeks();
  // Dibuka dari dalam satu usaha: usaha itu langsung terpilih, jabatannya menyesuaikan jenis usahanya.
  const awal = shops.find((s) => s.id === shopId);
  const [name, setName] = useState('');
  const [username, setUsername] = useState(`${slug(awal?.name ?? shops[0]?.name ?? 'toko')}-`);
  const [password, setPassword] = useState(genPassword);
  const [shopIds, setShopIds] = useState<string[]>(awal ? [awal.id] : shops.length === 1 ? [shops[0].id] : []);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [role, setRole] = useState(awal?.kind === 'pinjaman' ? 'petugas' : 'kasir');
  const [kas, setKas] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [made, setMade] = useState<string | null>(null);
  const butuhRekening = perluRekening(shopIds, kasOptions, extras);
  const validUser = STAFF_USERNAME_RE.test(normStaffUsername(username));

  const save = async () => {
    if (!name.trim()) {
      setError('Isi nama anggota.');
      return;
    }
    if (!validUser) {
      setError('Username harus berbentuk toko-nama, mis. cxa-rina.');
      return;
    }
    if (password.length < 8) {
      setError('Sandi minimal 8 karakter.');
      return;
    }
    if (!shopIds.length) {
      setError('Pilih minimal satu usaha.');
      return;
    }
    if (butuhRekening && !accountId && !accounts[0]) {
      setError('Pilih rekening tujuan.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await teamService.create({
        name: name.trim(),
        username,
        password,
        shopIds,
        accountId: butuhRekening ? accountId || accounts[0].id : '',
        ...(extras ? { role, kas: kasFor(shopIds, kasOptions, kas) } : {}),
      });
      setMade(
        `Login Leosiqra Tim\n${loginUrl}\nUsername: ${normStaffUsername(username)}\nSandi: ${password}\n\nSetelah masuk, ganti sandi lewat ikon kunci.`,
      );
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal membuat akun.');
    }
    setBusy(false);
  };

  if (made) {
    return (
      <div className="space-y-3 rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-500/10">
        <p className="fs-16 font-extrabold text-emerald-900 dark:text-emerald-200">{tr('Akun tim dibuat')}</p>
        <pre className="whitespace-pre-wrap rounded-xl bg-white p-3 font-sans fs-12 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {made}
        </pre>
        <p className="fs-11 text-emerald-800/80 dark:text-emerald-200/70">
          {tr('Sandi ini hanya tampil sekarang. Kirim ke anggotamu lewat jalur pribadi (bukan grup).')}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              navigator.clipboard.writeText(made).then(
                () => onToast('Info login tersalin.'),
                () => onToast('Tidak bisa menyalin otomatis.'),
              )
            }
            className="flex items-center justify-center gap-1.5 h-11 rounded-xl bg-white fs-13 font-bold text-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Copy size={13} /> {tr('Salin info login')}
          </button>
          <button
            type="button"
            onClick={onDone}
            className="flex items-center justify-center gap-1.5 h-11 rounded-xl bg-emerald-600 fs-13 font-bold text-white"
          >
            <Check size={13} /> {tr('Selesai')}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="fs-12 font-semibold text-rose-600">
          {trBebas(error)}
        </p>
      )}
      <label className="block">
        <span className={labelCls}>{tr('Nama')}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder={tr('mis. {a}', { a: 'Rina' })}
          className={fieldCls}
        />
      </label>
      <label className="block">
        <span className={labelCls}>{tr('Username (toko-nama)')}</span>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[\s@]/g, ''))}
          maxLength={31}
          autoCapitalize="none"
          placeholder="cxa-rina"
          className={cn(fieldCls, /-./.test(username) && !validUser && 'ring-rose-300')}
        />
      </label>
      <label className="block">
        <span className={labelCls}>{tr('Sandi awal')}</span>
        <span className="flex gap-2">
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={100}
            className={cn(fieldCls, 'font-mono')}
          />
          <button
            type="button"
            onClick={() => setPassword(genPassword())}
            aria-label={tr('Buat sandi acak')}
            className="shrink-0 rounded-2xl bg-slate-100 px-3 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          >
            <Wand2 size={15} />
          </button>
        </span>
      </label>
      {extras && <JabatanPicker value={role} onChange={setRole} />}
      <div>
        <span className={labelCls}>{tr('Usaha yang dipegang')}</span>
        <ShopPicker shops={shops} value={shopIds} onChange={setShopIds} />
      </div>
      {extras && <KasPicker shops={shops} shopIds={shopIds} options={kasOptions} value={kas} onChange={setKas} />}
      {butuhRekening && (
        <label className="block">
          <span className={labelCls}>{tr('Usaha tanpa buku usaha: uang masuk ke rekening (dikunci)')}</span>
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={fieldCls}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-12 rounded-xl bg-slate-100 px-5 fs-14 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {tr('Batal')}
        </button>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 fs-14 font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {tr('Buat akun')}
        </button>
      </div>
    </div>
  );
}

function MemberEdit({
  m,
  shops,
  accounts,
  kasOptions,
  extras,
  onDone,
  onRefresh,
  onError,
}: {
  m: TeamMember;
  shops: Shop[];
  accounts: { id: string; name: string }[];
  kasOptions: KasOption[];
  extras: boolean;
  onDone: (msg: string) => void;
  /** Simpan tanpa menutup panel (foto). */
  onRefresh: (msg: string) => void;
  onError: (e: string) => void;
}) {
  const { b, tr } = useTeks();
  const [shopIds, setShopIds] = useState(m.shop_ids);
  const [accountId, setAccountId] = useState(m.account_id ?? accounts[0]?.id ?? '');
  const [role, setRole] = useState(m.role || 'kasir');
  const [kas, setKas] = useState<Record<string, string>>(m.kas ?? {});
  const [kartu, setKartu] = useState(false);
  const butuhRekening = perluRekening(shopIds, kasOptions, extras);
  const shopKartu = shops.find((s) => m.shop_ids.includes(s.id)) ?? shops[0];
  const [newPw, setNewPw] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      onDone(msg);
    } catch (e) {
      onError(e instanceof Error && e.message ? e.message : 'Gagal.');
      setBusy(false);
    }
  };
  const btn = 'flex min-h-11 items-center justify-center gap-1.5 rounded-xl py-2 fs-13 font-bold disabled:opacity-40';
  return (
    <div className="space-y-4">
      {extras && (
        <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <FotoStaf m={m} className="h-14 w-14" />
          <span className="flex flex-1 flex-wrap gap-2">
            <label
              className={cn(
                btn,
                'cursor-pointer bg-white px-3 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700',
              )}
            >
              <Camera size={13} /> {m.has_photo ? tr('Ganti foto') : tr('Tambah foto')}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  setBusy(true);
                  void fotoKeBase64(f, 1000)
                    .then((img) => teamService.setPhoto(m.id, img))
                    .then(() => onRefresh(tr('Foto {a} disimpan.', { a: m.name })))
                    .catch((err) => onError(err instanceof Error && err.message ? err.message : 'Foto gagal disimpan.'))
                    .finally(() => setBusy(false));
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => setKartu((v) => !v)}
              className={cn(btn, 'bg-slate-900 px-3 text-white dark:bg-white dark:text-slate-900')}
            >
              <IdCard size={13} /> {kartu ? tr('Tutup kartu') : tr('Kartu staf')}
            </button>
          </span>
        </div>
      )}
      {kartu && shopKartu && (
        <KartuView
          shop={shopKartu}
          data={{
            jenis: 'STAF',
            nama: m.name,
            nomor: m.staff_no ?? '—',
            baris: [
              ['Jabatan', jabatanLabel(m.role)],
              [
                'Usaha',
                m.shop_ids
                  .map((sid) => shops.find((s) => s.id === sid)?.name)
                  .filter(Boolean)
                  .join(', ') || '—',
              ],
            ],
            fotoUrl: m.has_photo ? teamService.photoUrl(m) : null,
          }}
          namaFile={`Kartu-Staf-${(m.staff_no ?? m.name).replace(/[^\w-]+/g, '-')}.png`}
          wa={null}
          pesanWa={`Kartu staf ${shopKartu.name} — ${m.name} (${m.staff_no ?? ''}).`}
          catatan="Kartu staf hanya memuat nama, jabatan, nomor staf, dan usaha. QR hanya berisi nomor staf."
        />
      )}
      {extras && <JabatanPicker value={role} onChange={setRole} />}
      <div>
        <span className={labelCls}>{tr('Usaha yang dipegang')}</span>
        <ShopPicker shops={shops} value={shopIds} onChange={setShopIds} />
      </div>
      {extras && <KasPicker shops={shops} shopIds={shopIds} options={kasOptions} value={kas} onChange={setKas} />}
      {butuhRekening && (
        <label className="block">
          <span className={labelCls}>{tr('Usaha tanpa buku usaha: rekening tujuan')}</span>
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={fieldCls}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        type="button"
        disabled={busy || !shopIds.length}
        onClick={() =>
          run(
            () =>
              teamService.update(m.id, {
                shopIds,
                ...(butuhRekening && accountId ? { accountId } : {}),
                ...(extras ? { role, kas: kasFor(shopIds, kasOptions, kas) } : {}),
              }),
            role !== m.role ? tr('Akses disimpan. {a} perlu masuk ulang (jabatan berubah).', { a: m.name }) : 'Akses tim disimpan.',
          )
        }
        className={cn(btn, 'h-12 w-full bg-emerald-600 fs-14 text-white hover:bg-emerald-700')}
      >
        <Check size={13} /> {tr('Simpan akses')}
      </button>
      {newPw !== null ? (
        <div className="flex gap-2">
          <input
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            className={cn(fieldCls, 'py-2 font-mono')}
            aria-label={tr('Sandi baru')}
          />
          <button
            type="button"
            disabled={busy || newPw.length < 8}
            onClick={() =>
              run(
                () => teamService.update(m.id, { password: newPw }),
                tr('Sandi {a} direset: {b} — kirim lewat jalur pribadi.', { a: m.name, b: newPw }),
              )
            }
            className={cn(btn, 'shrink-0 bg-emerald-600 px-4 text-white')}
          >
            {tr('Reset')}
          </button>
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 min-[380px]:grid-cols-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setNewPw(genPassword())}
          className={cn(btn, 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200')}
        >
          <KeyRound size={13} /> {tr('Reset sandi')}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            run(
              () => teamService.update(m.id, { disabled: !m.disabled }),
              m.disabled ? tr('{a} diaktifkan.', { a: m.name }) : tr('{a} dinonaktifkan & dikeluarkan.', { a: m.name }),
            )
          }
          className={cn(btn, 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300')}
        >
          <Power size={13} /> {b === 'id' ? (m.disabled ? 'Aktifkan' : 'Nonaktifkan') : m.disabled ? tr('Aktifkan akun') : tr('Nonaktifkan akun')}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            confirmDel
              ? run(() => teamService.remove(m.id), tr('Akun {a} dihapus. Penjualannya tetap tercatat.', { a: m.name }))
              : setConfirmDel(true)
          }
          className={cn(
            btn,
            confirmDel ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
          )}
        >
          <Trash2 size={13} /> {confirmDel ? tr('Yakin?') : tr('Hapus')}
        </button>
      </div>
    </div>
  );
}
