'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';

// Halaman yang sudah pernah tampil di sesi ini. Kunjungan berikutnya (pindah tab bolak-balik)
// tampil langsung tanpa animasi masuk — seperti aplikasi asli; dulu tiap pindah tab semua
// kartu muncul ulang bergeser dan terasa patah-patah.
const seenPaths = new Set<string>();

function useAnimateOnce() {
  const pathname = usePathname();
  const [animateIn] = useState(() => !seenPaths.has(pathname));
  useEffect(() => {
    seenPaths.add(pathname);
  }, [pathname]);
  return animateIn;
}

interface FadeInProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

// Cuma transform+opacity (GPU-composited) & durasi pendek supaya tidak bikin HP lag.
export function FadeIn({ children, className, delay = 0 }: FadeInProps) {
  const animateIn = useAnimateOnce();
  return (
    <motion.div
      initial={animateIn ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerListProps {
  children: React.ReactNode;
  className?: string;
}

// Dipasangkan dengan StaggerItem. Batasi stagger di tiap pemakaian supaya list
// panjang tetap langsung tappable, tidak menunggu animasi selesai.
export function StaggerList({ children, className }: StaggerListProps) {
  const animateIn = useAnimateOnce();
  return (
    <motion.div
      initial={animateIn ? 'hidden' : false}
      animate="show"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.05 } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
