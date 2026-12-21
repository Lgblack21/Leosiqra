'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { animate, useMotionValue } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  format: (n: number) => string;
  className?: string;
}

// Angka langsung tampil apa adanya saat halaman dibuka atau data baru tiba (seperti
// aplikasi bank — dulu selalu menghitung naik dari 0 tiap pindah tab dan terasa glitch).
// Hitung naik singkat hanya kalau nominal yang sudah tampil berubah, mis. sesudah catat
// transaksi. Teks di-update langsung ke DOM lewat ref, bukan re-render React tiap frame.
export function AnimatedNumber({ value, format, className }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(value);
  const formatRef = useRef(format);

  // Isi awal sebelum layar digambar → tidak ada kedipan kosong/0. Juga menyimpan format
  // terbaru (mis. mata uang) untuk dipakai animasi.
  useLayoutEffect(() => {
    formatRef.current = format;
    if (ref.current) ref.current.textContent = format(motionValue.get());
  });

  useEffect(() => {
    const from = motionValue.get();
    if (from === value) return;
    // Dari 0 (data baru tiba) → langsung angka akhir, tanpa hitung naik.
    if (from === 0) {
      motionValue.set(value);
      if (ref.current) ref.current.textContent = formatRef.current(value);
      return;
    }
    const controls = animate(motionValue, value, {
      duration: 0.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = formatRef.current(v);
      },
    });
    return () => {
      controls.stop();
      // Dihentikan di tengah jalan → jangan tinggalkan angka setengah jadi.
      motionValue.set(value);
    };
  }, [value, motionValue]);

  return <span ref={ref} className={className} />;
}
