'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'framer-motion';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** Konten yang nempel di bawah, di luar area scroll — dipakai buat keypad
   * numerik AddTransactionSheet yang harus tetap kelihatan sementara
   * kategori/rekening/catatan di atasnya bisa di-scroll. */
  footer?: React.ReactNode;
  /** Tanpa padding & pegangan menimpa konten — untuk sheet yang punya panel
   * berwarna sampai pinggir (AddTransactionSheet). */
  bare?: boolean;
}

// Threshold buat swipe-to-dismiss: cukup salah satu terpenuhi (jarak geser
// jauh ATAU geseran cepat) — dua-duanya harus dipenuhi bikin dismiss terasa
// "berat"/tidak responsif di HP.
const DISMISS_OFFSET = 120;
const DISMISS_VELOCITY = 500;

export function BottomSheet({ isOpen, onClose, title, children, footer, bare }: BottomSheetProps) {
  // Kunci scroll body hanya selama terbuka, lalu kembalikan nilai sebelumnya —
  // sheet bertumpuk (mis. Kategori baru di atas Catat transaksi) tidak boleh
  // membuka kunci milik sheet di bawahnya.
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev === 'hidden' ? 'hidden' : 'unset';
    };
  }, [isOpen]);

  const handleDragEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > DISMISS_OFFSET || info.velocity.y > DISMISS_VELOCITY) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={handleDragEnd}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            <div
              className={
                bare
                  ? 'pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center pt-2.5'
                  : 'shrink-0 flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing'
              }
            >
              <div
                className={
                  bare
                    ? 'w-10 h-1.5 rounded-full bg-white/50'
                    : 'w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700'
                }
              />
            </div>

            {title && (
              <div className="px-6 pb-3 shrink-0">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">{title}</h3>
              </div>
            )}

            <div
              className={
                bare ? 'overflow-y-auto custom-scrollbar flex-1' : 'px-6 pb-6 overflow-y-auto custom-scrollbar flex-1'
              }
            >
              {children}
            </div>

            {footer ? <div className="shrink-0">{footer}</div> : <div className="pb-[env(safe-area-inset-bottom)]" />}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
