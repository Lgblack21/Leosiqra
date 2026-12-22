'use client';

import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { useTeks } from '@/lib/bahasa/teks';

interface FabProps {
  onClick: () => void;
  isOpen?: boolean;
}

// Tombol Catat di tengah bilah bawah: kotak belah ketupat (diputar 45°), ikon tetap tegak.
export function Fab({ onClick, isOpen = false }: FabProps) {
  const { tr } = useTeks();
  return (
    <motion.button
      type="button"
      onClick={() => {
        lightTap();
        onClick();
      }}
      aria-label={tr('Tambah Transaksi')}
      whileTap={{ scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
      className="fixed z-40 left-1/2 -ml-[26px] bottom-[calc(env(safe-area-inset-bottom)+40px)] flex h-[52px] w-[52px] items-center justify-center"
    >
      <span
        aria-hidden
        className={`absolute inset-0 rotate-45 rounded-[16px] border-[3px] border-white bg-gradient-to-br from-violet-400 via-indigo-500 to-indigo-600 dark:border-slate-900 ${isOpen ? 'shadow-lg' : 'breathe'}`}
      />
      <motion.span
        animate={{ rotate: isOpen ? 135 : 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 20 }}
        className="relative flex items-center justify-center text-white"
      >
        <Plus size={26} strokeWidth={2.6} />
      </motion.span>
    </motion.button>
  );
}
