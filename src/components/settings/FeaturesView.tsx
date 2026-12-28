'use client';

import { useEffect, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { Plus, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FEATURES, featuresFromIds, type Feature, type FeatureId } from '@/lib/features';
import { useFeatures } from '@/lib/useFeatures';
import { useFeedback } from '@/components/ui/Feedback';
import { useTeks } from '@/lib/bahasa/teks';

// Panel Pengaturan → Fitur. "Fitur kamu" tampil di menu samping; "Fitur
// lainnya" disembunyikan. × mematikan (hanya dari menu — datanya tetap ada,
// halamannya tetap bisa dibuka), + menyalakan. Tersimpan di akun (semua perangkat).

function FeatureTile({
  f,
  mode,
  onToggle,
  onOpen,
}: {
  f: Feature;
  mode: 'on' | 'off';
  onToggle: () => void;
  onOpen: () => void;
}) {
  const { tr, trBebas } = useTeks();
  const nama = trBebas(f.label);
  const Icon = f.icon;
  return (
    <div className="relative flex flex-col items-center gap-2 text-center">
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'flex h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-gradient-to-br shadow-[inset_0_-3px_0_rgba(15,23,42,0.06)] transition-transform hover:-translate-y-0.5 sm:h-[76px] sm:w-[76px]',
          f.tint,
          mode === 'off' && 'opacity-80',
        )}
        aria-label={tr('Buka {a}', { a: nama })}
      >
        <Icon size={30} strokeWidth={1.8} />
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-label={tr(mode === 'on' ? 'Matikan {a}' : 'Aktifkan {a}', { a: nama })}
        className={cn(
          'absolute -top-1.5 right-1/2 flex h-7 w-7 translate-x-[42px] items-center justify-center rounded-full shadow-md ring-2 ring-white transition-colors sm:translate-x-[46px]',
          mode === 'on'
            ? 'bg-slate-900 text-white hover:bg-rose-600'
            : 'bg-white text-slate-700 hover:bg-indigo-600 hover:text-white',
        )}
      >
        {mode === 'on' ? <X size={14} strokeWidth={2.6} /> : <Plus size={15} strokeWidth={2.6} />}
      </button>
      <span
        className={cn(
          'line-clamp-2 max-w-[92px] fs-13 leading-tight',
          mode === 'on' ? 'font-semibold text-slate-800' : 'text-slate-500',
        )}
      >
        {nama}
      </span>
    </div>
  );
}

export function FeaturesView({ editing, open }: { editing: boolean; open: (href: string) => void }) {
  const { tr, trBebas } = useTeks();
  const { toast } = useFeedback();
  const { active, save, refresh } = useFeatures();
  const reduce = useReducedMotion();
  const [busy, setBusy] = useState(false);
  // Panel dibuka → ambil daftar terbaru dari server.
  useEffect(() => {
    void refresh();
  }, [refresh]);
  // Tile terbang antara "Fitur kamu" ⇄ "Fitur lainnya" (layoutId sama).
  const fly = (id: string, children: React.ReactNode) => (
    <motion.div
      key={id}
      layoutId={reduce ? undefined : `feat-${id}`}
      layout={!reduce}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
    >
      {children}
    </motion.div>
  );
  const mine = featuresFromIds(active);
  const others = FEATURES.filter((f) => !active.includes(f.id));

  const apply = async (next: FeatureId[], message: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await save(next);
      toast.success(message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menyimpan fitur.'));
    } finally {
      setBusy(false);
    }
  };
  const turnOff = (f: Feature) =>
    void apply(
      active.filter((id) => id !== f.id),
      tr('{a} dimatikan — datanya tetap aman.', { a: trBebas(f.label) }),
    );
  const turnOn = (f: Feature) => void apply([...active, f.id], tr('{a} aktif di menu.', { a: trBebas(f.label) }));

  return (
    <LayoutGroup>
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => open('/fitur')}
          className="web-keep flex w-full items-center gap-3 rounded-[20px] bg-slate-950 p-4 text-left text-white"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 to-orange-400 fs-18">
            ✨
          </span>
          <span className="flex-1">
            <span className="block fs-14.5 font-black">{tr('Lihat Semua fitur')}</span>
            <span className="block fs-12.5 text-white/65">{tr('Semua fitur dengan status terbarunya')}</span>
          </span>
          <span className="text-white/60">›</span>
        </button>
        <p className="px-1 fs-14 leading-relaxed text-slate-500">
          {editing
            ? tr(
                'Ketuk × untuk mematikan, + untuk menyalakan. Mematikan hanya menyembunyikan dari menu — data tidak hilang.',
              )
            : tr('Nyalakan yang kamu pakai saja, menu tetap ringkas. Ketuk ikon untuk membuka fiturnya.')}
        </p>

        <section className="rounded-[24px] bg-slate-50 p-4">
          <div className="mb-3 flex items-baseline justify-between px-1">
            <h3 className="fs-15 font-bold text-slate-900">{tr('Fitur kamu')}</h3>
            <span className="flex items-center gap-1 fs-13 font-medium text-indigo-600">
              <Check size={13} /> {tr('{a} aktif', { a: mine.length })}
            </span>
          </div>
          {mine.length ? (
            <div className="grid grid-cols-3 gap-x-2 gap-y-4 pt-2 sm:grid-cols-4">
              {mine.map((f) =>
                fly(
                  f.id,
                  editing ? (
                    <FeatureTile f={f} mode="on" onToggle={() => turnOff(f)} onOpen={() => turnOff(f)} />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-center">
                      <button
                        type="button"
                        onClick={() => open(f.href)}
                        className={cn(
                          'flex h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-gradient-to-br shadow-[inset_0_-3px_0_rgba(15,23,42,0.06)] transition-transform hover:-translate-y-0.5 sm:h-[76px] sm:w-[76px]',
                          f.tint,
                        )}
                        aria-label={tr('Buka {a}', { a: trBebas(f.label) })}
                      >
                        <f.icon size={30} strokeWidth={1.8} />
                      </button>
                      <span className="line-clamp-2 max-w-[92px] fs-13 font-semibold leading-tight text-slate-800">
                        {trBebas(f.label)}
                      </span>
                    </div>
                  ),
                ),
              )}
            </div>
          ) : (
            <p className="px-1 py-4 fs-14 text-slate-500">
              {tr('Belum ada fitur aktif. Tambahkan dari daftar di bawah.')}
            </p>
          )}
        </section>

        <section className="px-1">
          <h3 className="mb-3 fs-15 font-bold text-slate-900">{tr('Fitur lainnya')}</h3>
          {others.length ? (
            <div className="grid grid-cols-3 gap-x-2 gap-y-4 pt-2 sm:grid-cols-4">
              {others.map((f) =>
                fly(
                  f.id,
                  <FeatureTile
                    f={f}
                    mode="off"
                    onToggle={() => turnOn(f)}
                    onOpen={() => (editing ? turnOn(f) : open(f.href))}
                  />,
                ),
              )}
            </div>
          ) : (
            <p className="py-2 fs-14 text-slate-500">{tr('Semua fitur sudah aktif.')}</p>
          )}
        </section>
      </div>
    </LayoutGroup>
  );
}
