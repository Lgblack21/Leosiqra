'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { FeedbackProvider } from '@/components/ui/Feedback';
import { KategoriBaruView } from '@/components/settings/CategoryBudgetViews';
import { useTheme } from '@/context/ThemeContext';

// true hanya di browser (sesudah hidrasi) — HTML statis dibuat tanpa tahu mode/DOM.
const noop = () => () => undefined;
const useMounted = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

/**
 * Bingkai untuk tampilan Pengaturan web (Kategori dkk.) di app HP: tampilan itu
 * belum punya varian dark:, jadi mode gelap memakai scope .web-dark (sama seperti
 * Input Cepat), dan membawa FeedbackProvider sendiri karena layout /app tidak.
 */
export function WebViewFrame({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  return (
    <FeedbackProvider>
      <div className={mounted && resolvedTheme === 'dark' ? 'web-dark' : undefined}>{children}</div>
    </FeedbackProvider>
  );
}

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
  const mounted = useMounted();
  const { resolvedTheme } = useTheme();
  if (!mounted) return null;
  // Portal keluar dari pembungkus .dark milik AppShell → pasang .dark lagi di sini.
  return createPortal(
    <div className={resolvedTheme === 'dark' ? 'dark' : undefined}>
      <BottomSheet isOpen={open} onClose={onClose} title="Kategori baru">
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
