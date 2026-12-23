'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { Bell, CheckCheck, ChevronDown, RotateCcw, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { notificationService, type AppNotification } from '@/lib/services/notificationService';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

// Riwayat notifikasi (lonceng) — dipakai panel lonceng web (NotificationBell)
// dan halaman /app/notifikasi. Varian dark: hanya aktif di /app (scope .dark);
// web memakai .web-dark yang memetakan ulang warna sendiri.

const timeAgo = (iso: string, { tr, tgl }: AlatTeks) => {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (mins < 1) return tr('baru saja');
  if (mins < 60) return tr('{n} mnt lalu', { n: mins });
  const h = Math.round(mins / 60);
  if (h < 24) return tr('{n} jam lalu', { n: h });
  const d = Math.round(h / 24);
  return d < 7 ? tr('{n} hari lalu', { n: d }) : tgl(new Date(iso), { day: 'numeric', month: 'short' });
};

// Lama tombol Urungkan tampil setelah notifikasi dihapus.
const UNDO_MS = 5000;
const byNewest = (a: AppNotification, b: AppNotification) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

// pollMs: muat ulang berkala (lonceng di header); 0 = hanya saat dipasang &
// saat tab aktif lagi.
export function useNotifications(pollMs = 0) {
  const { tr } = useTeks();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [unread, setUnread] = useState(0);
  // Notifikasi terakhir yang dihapus (untuk Urungkan) + pesan gagal.
  const [undo, setUndo] = useState<AppNotification | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Id yang sedang dihapus: muatan ulang yang berangkat sebelum DELETE selesai
  // tidak boleh memunculkannya lagi.
  const pending = useRef(new Set<string>());

  const load = useCallback(() => {
    notificationService
      .list()
      .then((r) => {
        const hidden = pending.current;
        setItems(hidden.size ? r.items.filter((x) => !hidden.has(x.id)) : r.items);
        setUnread(
          Math.max(0, r.unread - (hidden.size ? r.items.filter((x) => hidden.has(x.id) && !x.read).length : 0)),
        );
      })
      .catch(() => setItems((cur) => cur ?? []));
  }, []);

  useEffect(() => {
    load();
    const id = pollMs > 0 ? window.setInterval(load, pollMs) : 0;
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    // Push yang masuk saat aplikasi HP dibuka (lihat PUSH_EVENT di nativePush) → angka lonceng ikut naik.
    window.addEventListener('leosiqra:push', load);
    return () => {
      if (id) window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('leosiqra:push', load);
    };
  }, [load, pollMs]);

  const markRead = useCallback((n: AppNotification) => {
    if (n.read) return;
    setItems((cur) => cur?.map((x) => (x.id === n.id ? { ...x, read: true } : x)) ?? cur);
    setUnread((u) => Math.max(0, u - 1));
    void notificationService.markRead(n.id).catch(() => undefined);
  }, []);

  const readAll = useCallback(async () => {
    setItems((cur) => cur?.map((x) => ({ ...x, read: true })) ?? cur);
    setUnread(0);
    await notificationService.markAllRead().catch(() => load());
  }, [load]);

  useEffect(() => {
    if (!undo && !error) return;
    const t = window.setTimeout(() => {
      setUndo(null);
      setError(null);
    }, UNDO_MS);
    return () => window.clearTimeout(t);
  }, [undo, error]);

  // Tidak permanen: server hanya menandai deleted_at, Urungkan memulihkannya.
  const remove = useCallback(
    (n: AppNotification) => {
      pending.current.add(n.id);
      setItems((cur) => cur?.filter((x) => x.id !== n.id) ?? cur);
      if (!n.read) setUnread((u) => Math.max(0, u - 1));
      setError(null);
      setUndo(n);
      notificationService
        .remove(n.id)
        .catch((e: unknown) => {
          setItems((cur) => (cur && !cur.some((x) => x.id === n.id) ? [...cur, n].sort(byNewest) : cur));
          if (!n.read) setUnread((u) => u + 1);
          setUndo((u) => (u?.id === n.id ? null : u));
          setError(e instanceof Error && e.message ? e.message : tr('Gagal menghapus notifikasi.'));
        })
        .finally(() => pending.current.delete(n.id));
    },
    [tr],
  );

  const restore = useCallback(() => {
    const n = undo;
    if (!n) return;
    setUndo(null);
    setItems((cur) => (cur && !cur.some((x) => x.id === n.id) ? [...cur, n].sort(byNewest) : cur));
    if (!n.read) setUnread((u) => u + 1);
    // Tunggu DELETE (kalau masih berjalan) supaya urutannya tidak terbalik di server.
    const run = () => notificationService.restore(n.id).catch(() => load());
    if (pending.current.has(n.id)) window.setTimeout(run, 600);
    else void run();
  }, [undo, load]);

  return { items, unread, load, markRead, readAll, remove, restore, undo, error };
}

// Notifikasi sejenis yang berulang (mis. "🤝 Tagihan hari ini" tiap pagi) dilipat
// di bawah yang terbaru. Sejenis = URL tujuan sama + emoji pembuka yang sama
// (atau judul sama setelah angka dibuang kalau tanpa emoji).
const groupKey = (n: AppNotification) => {
  const lead = n.title.match(/^\p{Extended_Pictographic}/u)?.[0];
  return `${n.url ?? ''}|${lead ?? n.title.replace(/[\d.,]+/g, '#').toLowerCase()}`;
};
const groupSimilar = (items: AppNotification[]) => {
  const groups: { key: string; head: AppNotification; rest: AppNotification[] }[] = [];
  const byKey = new Map<string, (typeof groups)[number]>();
  for (const n of items) {
    const key = groupKey(n);
    const g = byKey.get(key);
    if (g) g.rest.push(n);
    else {
      const ng = { key, head: n, rest: [] };
      byKey.set(key, ng);
      groups.push(ng);
    }
  }
  return groups;
};

// Geser jauh / cepat ke kiri atau kanan = hapus.
const SWIPE_PX = 90;
const SWIPE_VELOCITY = 600;

export function NotificationItems({
  state,
  onNavigate,
  openUrl,
}: {
  state: ReturnType<typeof useNotifications>;
  onNavigate?: () => void;
  // /app membuka URL dengan caranya sendiri (openAppNotificationUrl: versi app, sheet transaksi).
  openUrl?: (url: string) => void;
}) {
  const { tr } = useTeks();
  const router = useRouter();
  const { items, markRead } = state;
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  const openItem = (n: AppNotification) => {
    markRead(n);
    if (!n.url) return;
    onNavigate?.();
    if (openUrl) return openUrl(n.url);
    const url = n.url;
    // Input Cepat membaca ?teks= saat dimuat → navigasi penuh.
    if (url.startsWith('/input-cepat')) window.location.href = url;
    else router.push(url);
  };

  if (items === null) return <p className="py-10 text-center fs-13 text-slate-400">{tr('Memuat…')}</p>;
  if (items.length === 0) {
    return (
      <>
        <div className="py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <Bell size={22} />
          </span>
          <p className="mt-3 fs-14 font-semibold text-slate-800 dark:text-slate-100">{tr('Belum ada notifikasi')}</p>
          <p className="mx-auto mt-0.5 max-w-[260px] fs-12 text-slate-500 dark:text-slate-400">
            {tr('Pengingat, ringkasan harian & wawasan dari Leosiqra akan muncul di sini.')}
          </p>
        </div>
        <UndoToast state={state} />
      </>
    );
  }
  return (
    <>
      <ul className="space-y-1">
        <AnimatePresence initial={false} custom={1}>
          {groupSimilar(items).flatMap(({ key, head, rest }) => {
            const row = (n: AppNotification) => (
              <NotificationRow key={n.id} n={n} onOpen={() => openItem(n)} onRemove={() => state.remove(n)} />
            );
            if (rest.length === 0) return [row(head)];
            const expanded = open.has(key);
            const unreadRest = rest.filter((n) => !n.read).length;
            return [
              row(head),
              ...(expanded ? rest.map(row) : []),
              <li key={`more-${key}`}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() =>
                    setOpen((cur) => {
                      const next = new Set(cur);
                      if (next.has(key)) next.delete(key);
                      else next.add(key);
                      return next;
                    })
                  }
                  className="ml-8 flex items-center gap-1 rounded-full px-2 py-1 fs-12 font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
                >
                  <ChevronDown size={14} className={cn('transition-transform', expanded && 'rotate-180')} />
                  {expanded ? tr('Sembunyikan') : tr('{a} notifikasi serupa sebelumnya', { a: rest.length })}
                  {!expanded && unreadRest > 0 && (
                    <span className="ml-1 rounded-full bg-indigo-500 px-1.5 fs-10 font-bold text-white">
                      {tr('{n} baru', { n: unreadRest })}
                    </span>
                  )}
                </button>
              </li>,
            ];
          })}
        </AnimatePresence>
      </ul>
      <UndoToast state={state} />
    </>
  );
}

function NotificationRow({ n, onOpen, onRemove }: { n: AppNotification; onOpen: () => void; onRemove: () => void }) {
  const { tr } = useTeks();
  const teks = useTeks();
  const { notif } = teks;
  const reduce = useReducedMotion();
  // Arah keluar: ikut arah geser; tombol X = ke kanan.
  const [dir, setDir] = useState(1);
  const dragged = useRef(false);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    window.setTimeout(() => (dragged.current = false), 0);
    if (Math.abs(info.offset.x) > SWIPE_PX || Math.abs(info.velocity.x) > SWIPE_VELOCITY) {
      setDir(info.offset.x < 0 ? -1 : 1);
      onRemove();
    }
  };

  return (
    <motion.li
      layout={!reduce}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto', x: 0 }}
      exit={
        reduce
          ? { opacity: 0, transition: { duration: 0.15 } }
          : {
              x: `${dir * 110}%`,
              opacity: 0,
              height: 0,
              marginTop: 0,
              transition: {
                x: { duration: 0.22, ease: [0.4, 0, 1, 1] },
                opacity: { duration: 0.2 },
                height: { delay: 0.16, duration: 0.2, ease: 'easeOut' },
                marginTop: { delay: 0.16, duration: 0.2 },
              },
            }
      }
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      drag={reduce ? false : 'x'}
      dragDirectionLock
      dragSnapToOrigin
      dragElastic={0.6}
      onDragStart={() => (dragged.current = true)}
      onDragEnd={onDragEnd}
      className="group relative touch-pan-y overflow-hidden"
    >
      <div
        className={cn(
          'flex items-start rounded-2xl transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60',
          !n.read && 'bg-indigo-50/60 dark:bg-indigo-500/10',
        )}
      >
        <button
          type="button"
          onClick={() => !dragged.current && onOpen()}
          className="flex min-w-0 flex-1 items-start gap-3 py-2.5 pl-3 text-left"
        >
          <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-indigo-500')} />
          <span className="min-w-0 flex-1">
            <span
              className={cn('block fs-14 leading-snug text-slate-900 dark:text-slate-100', !n.read && 'font-semibold')}
            >
              {notif(n.title)}
            </span>
            {n.body && (
              <span className="mt-0.5 block fs-12 leading-snug text-slate-500 dark:text-slate-400">
                {notif(n.body)}
              </span>
            )}
            <span className="mt-1 block fs-11 text-slate-400 dark:text-slate-500">{timeAgo(n.createdAt, teks)}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setDir(1);
            onRemove();
          }}
          aria-label={tr('Hapus notifikasi: {a}', { a: notif(n.title) })}
          title={tr('Hapus')}
          className="m-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 focus-visible:opacity-100 group-hover:opacity-100 dark:text-slate-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 [@media(hover:hover)]:opacity-0"
        >
          <X size={16} />
        </button>
      </div>
    </motion.li>
  );
}

// Toast "Notifikasi dihapus · Urungkan" — lewat portal supaya tidak ikut
// terpotong panel; selalu gelap supaya terbaca di tema terang & gelap.
function UndoToast({ state }: { state: ReturnType<typeof useNotifications> }) {
  const { tr } = useTeks();
  // Hanya dirender setelah daftar dimuat (klien), jadi document pasti ada.
  const { undo, error, restore } = state;
  const show = undo ?? error;
  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 z-[90] flex justify-center px-4 print:hidden"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 6rem)' }}
    >
      <AnimatePresence>
        {show && (
          <motion.div
            key={undo ? `u-${undo.id}` : 'err'}
            role="status"
            aria-live="polite"
            initial={{ y: 16, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="pointer-events-auto flex items-center gap-3 overflow-hidden rounded-full bg-slate-900 py-2 pl-4 pr-2 fs-13 text-white shadow-xl ring-1 ring-white/10"
          >
            <span>{undo ? tr('Notifikasi dihapus') : error}</span>
            {undo && (
              <button
                type="button"
                onClick={restore}
                className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-semibold text-indigo-200 hover:bg-white/20"
              >
                <RotateCcw size={13} /> {tr('Urungkan')}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

export function ReadAllButton({ state }: { state: ReturnType<typeof useNotifications> }) {
  const { tr } = useTeks();
  return (
    <button
      type="button"
      onClick={() => void state.readAll()}
      disabled={!state.unread}
      className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-100 py-2.5 fs-13 font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
    >
      <CheckCheck size={15} /> {tr('Tandai semua dibaca')}
    </button>
  );
}
