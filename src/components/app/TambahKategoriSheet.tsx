'use client';

import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { createPortal } from 'react-dom';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { KategoriBaruView, KategoriSection } from '@/components/settings/CategoryBudgetViews';
import { useTheme } from '@/context/ThemeContext';
import { WebViewFrame, useMounted } from '@/components/app/WebViewFrame';
import { useTeks } from '@/lib/bahasa/teks';

/**
 * "Tambah kategori" langsung dari sheet Catat transaksi di HP — tanpa keluar
 * dari catatan yang sedang diisi. Dipasang lewat portal ke body: sheet induknya
 * punya transform (animasi), dan `fixed` di dalam elemen ber-transform tidak
 * menutupi layar.
 */
export function TambahKategoriSheet({
  open,
  onClose,
  kind,
  existing,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  kind: 'pengeluaran' | 'pemasukan';
  existing: string[];
  onCreated: (name: string) => void;
}) {
  const { tr } = useTeks();
  const mounted = useMounted();
  const { resolvedTheme } = useTheme();
  if (!mounted) return null;
  // Portal keluar dari pembungkus .dark milik AppShell → pasang .dark lagi di sini.
  return createPortal(
    <div className={resolvedTheme === 'dark' ? 'dark' : undefined}>
      <BottomSheet isOpen={open} onClose={onClose} title={tr('Kategori baru')}>
        <WebViewFrame>
          <KategoriBaruView
            key={kind}
            initialKind={kind}
            existing={existing}
            onDone={(name) => {
              onCreated(name);
              onClose();
            }}
          />
        </WebViewFrame>
      </BottomSheet>
    </div>,
    document.body,
  );
}

type KategoriView = 'kategori' | 'kategori-detail' | 'kategori-baru';

/**
 * Kelola kategori lengkap (daftar, detail, tambah) sebagai sheet — dipakai Input
 * Cepat supaya "Kelola kategori" tidak keluar ke versi web atau ke luar PWA-nya.
 * Pembungkus `dark web-dark`: kelas dark: milik BottomSheet + pemetaan .web-dark
 * untuk tampilan Pengaturan, karena portal keluar dari pembungkus tema halaman.
 */
export function KelolaKategoriSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { tr } = useTeks();
  const mounted = useMounted();
  const { resolvedTheme } = useTheme();
  const [stack, setStack] = useState<KategoriView[]>(['kategori']);
  const view = stack[stack.length - 1];
  const go = (v: KategoriView) => setStack((s) => (v === 'kategori' ? ['kategori'] : [...s.filter((x) => x !== v), v]));
  const close = () => {
    setStack(['kategori']);
    onClose();
  };
  if (!mounted) return null;
  return createPortal(
    <div className={resolvedTheme === 'dark' ? 'dark web-dark' : undefined}>
      <BottomSheet isOpen={open} onClose={close}>
        <div className="mb-3 flex items-center gap-2">
          {stack.length > 1 && (
            <button
              type="button"
              onClick={() => setStack((s) => s.slice(0, -1))}
              aria-label={tr('Kembali')}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft size={17} />
            </button>
          )}
          <h3 className="text-lg font-black text-slate-900 dark:text-white">
            {view === 'kategori'
              ? tr('Kelola kategori')
              : view === 'kategori-baru'
                ? tr('Kategori baru')
                : tr('Detail kategori')}
          </h3>
        </div>
        <WebViewFrame>
          <KategoriSection view={view} go={go} />
        </WebViewFrame>
      </BottomSheet>
    </div>,
    document.body,
  );
}
