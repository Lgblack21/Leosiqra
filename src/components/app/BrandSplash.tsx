'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SplashDiam } from '@/components/app/AppEntrance';

// Layar pembuka bermerek untuk mode aplikasi (/app) dan Input Cepat, gaya
// aplikasi bank: latar biru muda bergelombang, logo + LEOSIQRA di tengah, catatan
// kecil di bawah. Selalu terang (tidak ikut dark mode) dan latarnya sama persis
// dengan layar masuk (/masuk) supaya perpindahannya mulus. Tampil minimal
// sebentar supaya animasinya terlihat, dan dibatasi maksimal supaya tidak
// menggantung kalau jaringan lambat.
const MIN_VISIBLE_MS = 1100;
const MAX_VISIBLE_MS = 6000;

interface BrandSplashProps {
  /** true kalau konten di belakangnya sudah siap ditampilkan. */
  ready: boolean;
  /** Label kecil di bawah nama, mis. "Input Cepat". */
  badge?: string;
  /** Sapaan personal, mis. nama depan user. */
  greetingName?: string | null;
}

export function BrandSplash({ ready, badge, greetingName }: BrandSplashProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [forceHide, setForceHide] = useState(false);

  useEffect(() => {
    const minTimer = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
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
          className="fixed inset-0 z-[9999] overflow-hidden"
          style={{ colorScheme: 'light' }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          aria-label="Memuat Leosiqra"
          role="status"
        >
          {/* Diam sejak gambar pertama — sama persis dengan gambar pembuka iPhone (public/splash/*)
              dan splash Android, jadi peralihannya tidak berkedip. Teks sapaan tanpa animasi pudar:
              di Safari iPhone teks yang memudar tampak berkotak pucat. */}
          <SplashDiam
            bawah={
              (badge || firstName) && (
                <>
                  {badge && (
                    <span className="mt-5 rounded-full bg-[#1E3A8A] px-3.5 py-1 text-xs font-black text-white shadow-lg shadow-blue-900/20">
                      ⚡ {badge}
                    </span>
                  )}
                  {firstName && <p className="mt-6 fs-15 font-bold text-slate-600">Halo, {firstName} 👋</p>}
                </>
              )
            }
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
