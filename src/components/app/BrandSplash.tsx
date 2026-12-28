'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SplashDiam } from '@/components/app/AppEntrance';
import { useTeks } from '@/lib/bahasa/teks';

const TARGET_LOGO_MS = 2500;
const MIN_SETELAH_SIAP_MS = 700;
const MAX_VISIBLE_MS = 6000;

export const sisaSplashMs = () =>
  Math.max(MIN_SETELAH_SIAP_MS, TARGET_LOGO_MS - (typeof performance === 'undefined' ? 0 : performance.now()));

interface BrandSplashProps {
  ready: boolean;
  badge?: string;
  greetingName?: string | null;
}

export function BrandSplash({ ready, badge, greetingName }: BrandSplashProps) {
  const { tr } = useTeks();
  const [minElapsed, setMinElapsed] = useState(false);
  const [forceHide, setForceHide] = useState(false);

  useEffect(() => {
    const minTimer = setTimeout(() => setMinElapsed(true), sisaSplashMs());
    const maxTimer = setTimeout(() => setForceHide(true), MAX_VISIBLE_MS);
    return () => {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, []);

  const visible = !forceHide && !(minElapsed && ready);
  const firstName = greetingName?.trim().split(/\s+/)[0] || null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="brand-splash"
          className="fixed inset-0 z-[10005] overflow-hidden"
          style={{ colorScheme: 'light' }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          aria-label="Memuat Leosiqra"
          role="status"
        >
          <SplashDiam
            bawah={
              (badge || firstName) && (
                <>
                  {badge && (
                    <span className="mt-5 rounded-full bg-[#1E3A8A] px-3.5 py-1 text-xs font-black text-white shadow-lg shadow-blue-900/20">
                      ⚡ {badge}
                    </span>
                  )}
                  {firstName && (
                    <p className="mt-6 fs-15 font-bold text-slate-600">
                      {tr('Halo,')} {firstName} 👋
                    </p>
                  )}
                </>
              )
            }
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
