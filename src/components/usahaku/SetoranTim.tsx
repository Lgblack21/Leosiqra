'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronDown, Loader2, Trash2 } from 'lucide-react';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { parseYmd } from '@/lib/hariLibur';
import { shopBookService, type ShopBook } from '@/lib/services/shopBookService';
import { shopLoanService, type AnggotaSetoran, type RekapTim, type TimPinjaman } from '@/lib/services/shopLoanService';
import type { Shop } from '@/lib/services/shopService';
import { cn, formatIDR } from '@/lib/utils';
import { PeriodPicker, usePeriodLabel } from './BerandaUsaha';
import { Inisial, Kosong, PanelUtama, panelCls } from './PinjamanUi';
import { UsahaSheet } from './UsahaSheet';
import { useTeks } from '@/lib/bahasa/teks';

// Usahaku › Setoran tim (usaha Pinjaman, khusus pemilik): uang tunai yang masih dipegang Petugas/Penagih, catat setoran,
// dan rekap siapa menagih berapa. Angka "dipegang" dihitung server (handleLoanTeam di Worker).
const money = (v: string) => Number(v.replace(/\D/g, '').slice(0, 10) || '0');
const moneyText = (n: number) => (n ? n.toLocaleString('id-ID') : '');
const JABATAN: Record<string, string> = { petugas: 'Petugas', penagih: 'Penagih', kasir: 'Kasir' };
const galat = (e: unknown, m: string) => (e instanceof Error && e.message ? e.message : m);
const alertCls = 'rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10';

type Jumlah = { angsuran: number; nAngsuran: number; lain: number; denda: number; cair: number; nCair: number };
const jumlahkan = (list: RekapTim[]): Jumlah => {
  const x: Jumlah = { angsuran: 0, nAngsuran: 0, lain: 0, denda: 0, cair: 0, nCair: 0 };
  for (const r of list) {
    if (r.type === 'angsuran') {
      x.angsuran += r.total;
      x.nAngsuran += r.n;
    } else if (r.type === 'pinjam_denda') x.denda += r.total;
    else if (r.type === 'pinjam_cair') {
      x.cair += r.total;
      x.nCair += r.n;
    } else x.lain += r.total;
  }
  return x;
};
const diterima = (j: Jumlah) => j.angsuran + j.lain + j.denda;

export function SetoranTim({ shop, book, variant, onToast, onTim }: { shop: Shop; book: ShopBook; variant: 'web' | 'app'; onToast: (m: string) => void; onTim: () => void }) {
  const { tr, trBebas } = useTeks();
  const { tgl: fmtTgl } = useTeks();
  const tgl = (s: string) => fmtTgl(parseYmd(s), { weekday: 'short', day: 'numeric', month: 'short' });
  const periodLabel = usePeriodLabel();
  const [data, setData] = useState<TimPinjaman | null>(null);
  const [error, setError] = useState('');
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [form, setForm] = useState<{ m: AnggotaSetoran; arah: 'terima' | 'kasih' } | null>(null);
  const load = useCallback(async () => {
    try {
      setData(await shopLoanService.tim(shop.id, range));
      setError('');
    } catch (e) {
      setError(galat(e, 'Gagal memuat setoran tim.'));
    }
  }, [shop.id, range]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat data saat halaman dibuka
    void load();
    return subscribeToCollectionChanges('shop_book', load);
  }, [load]);

  const rekap = useMemo(() => {
    const per = new Map<string, RekapTim[]>();
    for (const r of data?.rekap ?? []) per.set(r.staffId ?? '', [...(per.get(r.staffId ?? '') ?? []), r]);
    return [...per].map(([id, list]) => ({ id, list, j: jumlahkan(list) })).sort((a, b) => diterima(b.j) - diterima(a.j));
  }, [data]);

  if (error && !data) return <p role="alert" className={alertCls}>{trBebas(error)}</p>;
  if (!data) return <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />;

  const kasName = (id: string | null) => book.accounts.find((a) => a.id === id)?.name ?? tr('kas');
  const nama = (id: string) => (id ? (data.members.find((m) => m.id === id)?.name ?? tr('Akun lama')) : tr('Kamu (pemilik)'));
  // Akun yang sudah nonaktif/dihapus hanya tampil kalau masih memegang uang.
  const tampil = data.members.filter((m) => m.active || m.held !== 0);
  const total = tampil.reduce((a, m) => a + Math.max(0, m.held), 0);
  const label = periodLabel(range ?? data.range);

  const hapus = async (id: string, arah: string, amount: number) => {
    if (!window.confirm(arah === 'kasih'
          ? tr('Hapus catatan modal {a}? Kalau uangnya ikut dipindah kas, saldonya dikembalikan.', { a: formatIDR(amount) })
          : tr('Hapus catatan setoran {a}? Kalau uangnya ikut dipindah kas, saldonya dikembalikan.', { a: formatIDR(amount) }),
      )) return;
    try {
      await shopBookService.removeEntry(shop.id, id);
      onToast('Catatan dihapus.');
      await load();
    } catch (e) {
      onToast(galat(e, 'Gagal menghapus.'));
    }
  };

  return (
    <div className="space-y-4">
      {error && <p role="alert" className={alertCls}>{trBebas(error)}</p>}
      {!data.members.length ? (
        <Kosong>
          {tr('Belum ada Petugas atau Penagih di usaha ini.')}{' '}
          <button type="button" onClick={onTim} className="font-bold text-emerald-700 underline underline-offset-2 dark:text-emerald-300">
            {tr('Tambah di menu Tim')}
          </button>
        </Kosong>
      ) : !data.started ? (
        <MulaiSetoran shop={shop} members={tampil} onDone={onToast} />
      ) : (
        <>
          <PanelUtama className="p-5 pb-6 md:p-6 md:pb-7">
            <p className="fs-13 font-semibold text-white/75">{tr('Uang tunai di tangan tim')}</p>
            <p className="mt-1 fsh-32 font-extrabold leading-none tracking-tight tabular-nums md:fsh-38">{formatIDR(total)}</p>
            <p className="mt-2 fs-13 text-white/80">{tr('Yang mereka terima, dikurangi yang mereka cairkan dan yang sudah disetor.')}</p>
          </PanelUtama>
          <ul className={cn(panelCls, 'divide-y divide-slate-100 px-4 md:px-5 dark:divide-slate-800')}>
            {tampil.map((m) => {
              const tunai = !m.kasId || book.accounts.find((a) => a.id === m.kasId)?.kind === 'kas';
              return (
                <li key={m.id} className="py-4 xl:flex xl:items-center xl:gap-5">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Inisial nama={m.name} className="h-11 w-11" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate fs-15 font-extrabold text-slate-900 dark:text-white">{m.name}</p>
                      <p className="fs-12 leading-snug text-slate-500 dark:text-slate-400">
                        {m.active ? `${trBebas(JABATAN[m.role] ?? 'Tim')}${m.kasName ? tr(', dicatat ke {a}', { a: m.kasName }) : ''}` : tr('Akun sudah nonaktif')}
                      </p>
                    </div>
                    <p className={cn('shrink-0 fs-17 font-extrabold tabular-nums', m.held < 0 ? 'text-rose-600 dark:text-rose-300' : 'text-slate-900 dark:text-white')}>{formatIDR(m.held)}</p>
                  </div>
                  {(m.held < 0 || !tunai) && (
                    <p className="mt-2 fs-12 leading-snug text-slate-600 xl:mt-0 xl:max-w-56 dark:text-slate-300">
                      {m.held < 0 ? tr('Ia mencairkan lebih banyak dari uang yang tercatat dipegang. Catat uang yang kamu kasih.') : tr('Uangnya langsung masuk {a}, jadi tidak dihitung sebagai tunai.', { a: m.kasName ?? '' })}
                    </p>
                  )}
                  <div className="mt-3 flex gap-2 md:justify-end xl:mt-0 xl:shrink-0">
                    <button
                      type="button"
                      onClick={() => setForm({ m, arah: 'kasih' })}
                      className="h-10 flex-1 rounded-xl bg-slate-100 px-3.5 fs-13 font-bold text-slate-700 hover:bg-slate-200 md:flex-none dark:bg-slate-800 dark:text-slate-200"
                    >
                      {tr('Kasih modal')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ m, arah: 'terima' })}
                      disabled={m.held <= 0}
                      className="h-10 flex-1 rounded-xl bg-emerald-600 px-3.5 fs-13 font-bold text-white hover:bg-emerald-700 disabled:opacity-40 md:flex-none"
                    >
                      {tr('Terima setoran')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {data.members.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="fs-17 font-extrabold text-slate-900 dark:text-white">{tr('Rekap per orang')}</h2>
          <PeriodPicker range={data.range} onRange={setRange} />
          {rekap.length === 0 ? (
            <Kosong>{tr('Belum ada uang masuk atau pencairan {a}.', { a: label })}</Kosong>
          ) : (
            <ul className={cn(panelCls, 'divide-y divide-slate-100 px-4 md:px-5 dark:divide-slate-800')}>
              {rekap.map(({ id, list, j }) => (
                <li key={id || 'pemilik'}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 py-4">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate fs-15 font-extrabold text-slate-900 dark:text-white">{nama(id)}</span>
                        <span className="block fs-12 leading-snug text-slate-500 dark:text-slate-400">
                          {[
                            tr('{n} angsuran', { n: j.nAngsuran }),
                            j.lain > 0 ? tr('bunga & admin {a}', { a: formatIDR(j.lain) }) : '',
                            j.denda > 0 ? tr('denda {a}', { a: formatIDR(j.denda) }) : '',
                            j.nCair ? tr('mencairkan {n} pinjaman, {a}', { n: j.nCair, a: formatIDR(j.cair) }) : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block fs-16 font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">{formatIDR(diterima(j))}</span>
                        <span className="block fs-11 text-slate-500 dark:text-slate-400">{tr('diterima')}</span>
                      </span>
                      <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
                    </summary>
                    <ul className="mb-4 space-y-1.5 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/50">
                      {[...new Set(list.map((r) => r.date))].map((d) => {
                        const h = jumlahkan(list.filter((r) => r.date === d));
                        return (
                          <li key={d} className="flex items-baseline justify-between gap-3 fs-13 tabular-nums">
                            <span className="text-slate-600 dark:text-slate-300">
                              {tgl(d)}
                              <span className="fs-12 text-slate-500 dark:text-slate-400">
                                {h.nAngsuran > 0 && `, ${tr('{n} angsuran', { n: h.nAngsuran })}`}
                                {h.cair > 0 && `, ${tr('cair {a}', { a: formatIDR(h.cair) })}`}
                              </span>
                            </span>
                            <b className="shrink-0 text-slate-900 dark:text-white">{formatIDR(diterima(h))}</b>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {data.setoran.length > 0 && (
        <section className={cn(panelCls, 'p-4 md:p-5')}>
          <h2 className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Riwayat setoran')}</h2>
          <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
            {data.setoran.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', s.arah === 'terima' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300')}>
                  {s.arah === 'terima' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate fs-14 font-bold text-slate-900 dark:text-white">{s.arah === 'terima' ? tr('Setoran {a}', { a: s.nama }) : tr('Modal untuk {a}', { a: s.nama })}</span>
                  <span className="block fs-12 leading-snug text-slate-500 dark:text-slate-400">
                    {tgl(s.date)}
                    {s.fromId && s.toId ? `, ${tr('{a} ke {b}', { a: kasName(s.fromId), b: kasName(s.toId) })}` : ''}
                    {s.note?.includes(' · ') ? `, ${s.note.split(' · ').slice(1).join(' · ')}` : ''}
                  </span>
                </span>
                <span className="shrink-0 fs-14 font-extrabold tabular-nums text-slate-900 dark:text-white">{formatIDR(s.amount)}</span>
                <button type="button" onClick={() => hapus(s.id, s.arah, s.amount)} aria-label={tr('Hapus catatan {a} {b}', { a: s.nama, b: formatIDR(s.amount) })} className="-mr-2 flex h-10 w-9 shrink-0 items-center justify-center text-slate-400 hover:text-rose-600">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <UsahaSheet variant={variant} open={form !== null} onClose={() => setForm(null)} title={form ? (form.arah === 'terima' ? tr('Terima setoran {a}', { a: form.m.name }) : tr('Kasih modal ke {a}', { a: form.m.name })) : ''}>
        {form && (
          <SetorForm
            key={`${form.m.id}${form.arah}`}
            shop={shop}
            book={book}
            m={form.m}
            arah={form.arah}
            onDone={(t) => {
              setForm(null);
              onToast(t);
              void load();
            }}
          />
        )}
      </UsahaSheet>
    </div>
  );
}

/** Pertama kali: angsuran lama dianggap sudah diserahkan, kecuali yang diisi masih dipegang. */
function MulaiSetoran({ shop, members, onDone }: { shop: Shop; members: AnggotaSetoran[]; onDone: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const [sisa, setSisa] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mulai = async () => {
    setBusy(true);
    setError('');
    try {
      await shopLoanService.mulaiSetoran(shop.id, sisa);
      onDone('Setoran tim mulai dihitung.');
    } catch (e) {
      setError(galat(e, 'Gagal menyimpan.'));
      setBusy(false);
    }
  };
  return (
    <section className={cn(panelCls, 'space-y-4 p-5 md:p-6')}>
      <div>
        <h2 className="fs-17 font-extrabold text-slate-900 dark:text-white">{tr('Mulai hitung setoran tim')}</h2>
        <p className="mt-1 max-w-prose fs-14 leading-relaxed text-slate-600 dark:text-slate-300">
          {tr('Setelah ini, tiap angsuran tunai yang diterima tim tercatat sebagai uang yang mereka pegang sampai disetor ke kamu. Isi uang usaha yang sekarang masih mereka pegang. Kosongkan kalau semuanya sudah diserahkan.')}
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {members.map((m) => (
          <label key={m.id} className="block">
            <span className={labelCls}>{tr('Masih dipegang {a}', { a: m.name })}</span>
            <input value={moneyText(sisa[m.id] ?? 0)} onChange={(e) => setSisa((s) => ({ ...s, [m.id]: money(e.target.value) }))} inputMode="numeric" placeholder={tr('Rp 0')} className={cn(fieldCls, 'tabular-nums')} />
          </label>
        ))}
      </div>
      <p className="fs-12 text-slate-500 dark:text-slate-400">{tr('Saldo kas dan pinjaman tidak berubah. Titik awal ini hanya bisa diisi sekali.')}</p>
      {error && <p role="alert" className={alertCls}>{trBebas(error)}</p>}
      <button type="button" onClick={mulai} disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 fs-14 font-bold text-white hover:bg-emerald-700 disabled:opacity-50 md:w-auto">
        {busy && <Loader2 size={17} className="animate-spin" />} {tr('Mulai hitung')}
      </button>
    </section>
  );
}

function SetorForm({ shop, book, m, arah, onDone }: { shop: Shop; book: ShopBook; m: AnggotaSetoran; arah: 'terima' | 'kasih'; onDone: (t: string) => void }) {
  const { tr, trBebas } = useTeks();
  const kas = book.accounts.filter((a) => !a.archived);
  const terima = arah === 'terima';
  const [amount, setAmount] = useState(terima ? Math.max(0, m.held) : m.held < 0 ? -m.held : 0);
  const [accountId, setAccountId] = useState(m.kasId ?? kas.find((a) => a.isDefault)?.id ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const pindah = Boolean(m.kasId && accountId && accountId !== m.kasId);
  const namaKas = kas.find((a) => a.id === accountId)?.name ?? '';
  const simpan = async () => {
    if (!amount) return setError('Isi jumlah uangnya.');
    if (terima && amount > m.held) return setError(tr('Yang tercatat dipegang {a} cuma {b}.', { a: m.name, b: formatIDR(m.held) }));
    setBusy(true);
    setError('');
    try {
      await shopLoanService.catatSetoran(shop.id, { requestId, staffId: m.id, arah, amount, accountId, note });
      onDone(terima ? tr('Setoran {a} dari {b} tercatat.', { a: formatIDR(amount), b: m.name }) : tr('Modal {a} untuk {b} tercatat.', { a: formatIDR(amount), b: m.name }));
    } catch (e) {
      setError(galat(e, 'Gagal menyimpan.'));
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <p className="fs-13 text-slate-600 dark:text-slate-300">
        {tr('Tercatat dipegang sekarang')} <b className="tabular-nums text-slate-900 dark:text-white">{formatIDR(m.held)}</b>
      </p>
      <label className="block">
        <span className={labelCls}>{terima ? tr('Uang yang kamu terima') : tr('Uang yang kamu kasih')}</span>
        <input value={moneyText(amount)} onChange={(e) => setAmount(money(e.target.value))} inputMode="numeric" className={cn(fieldCls, 'fsh-22 font-extrabold tabular-nums')} />
      </label>
      {terima && amount > 0 && amount < m.held && <p className="fs-12 font-semibold text-amber-700 dark:text-amber-300">{tr('Sisanya {a} tetap tercatat dipegang {b}.', { a: formatIDR(m.held - amount), b: m.name })}</p>}
      <label className="block">
        <span className={labelCls}>{terima ? tr('Disimpan ke kas') : tr('Diambil dari kas')}</span>
        <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={fieldCls}>
          {kas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} · {formatIDR(a.balance)}
            </option>
          ))}
        </select>
        <span className="mt-1.5 block fs-12 leading-snug text-slate-500 dark:text-slate-400">
          {pindah ? (terima ? tr('Saldo pindah dari {a} ke {b}.', { a: m.kasName ?? '', b: namaKas }) : tr('Saldo pindah dari {a} ke {b}.', { a: namaKas, b: m.kasName ?? '' })) : tr('Kasnya sama dengan kas orang ini, jadi saldo kas tidak berubah.')}
        </span>
      </label>
      <label className="block">
        <span className={labelCls}>{tr('Catatan (opsional)')}</span>
        <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 80))} className={fieldCls} />
      </label>
      {error && <p role="alert" className={alertCls}>{trBebas(error)}</p>}
      <button type="button" onClick={simpan} disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 fs-15 font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
        {busy && <Loader2 size={18} className="animate-spin" />} {amount > 0 ? (terima ? tr('Terima {a}', { a: formatIDR(amount) }) : tr('Kasih {a}', { a: formatIDR(amount) })) : terima ? tr('Terima') : tr('Kasih')}
      </button>
    </div>
  );
}
