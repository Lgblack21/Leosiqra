'use client';

import { useEffect, useState } from 'react';
import { useTeks } from '@/lib/bahasa/teks';

// Animasi pembuka aplikasi Tim: logo lencana muncul membesar, kilau lewat, lalu memudar ke aplikasi.
// Sekali per sesi (tiap kali aplikasi dibuka dari layar utama = sesi baru), tidak muncul lagi saat pindah layar.
// Hormati "kurangi gerakan" di HP: tampil singkat tanpa animasi besar.
const KEY = 'tim-splash';

export function TimSplash() {
  const { tr } = useTeks();
  const [fase, setFase] = useState<'tampil' | 'pudar' | 'selesai'>('selesai');

  useEffect(() => {
    let sudah = false;
    try {
      sudah = sessionStorage.getItem(KEY) === '1';
      sessionStorage.setItem(KEY, '1');
    } catch {
      // penyimpanan diblokir — tetap tampil sekali
    }
    if (sudah) return;
    const pelan = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- splash hanya diputuskan setelah membaca sessionStorage di browser
    setFase('tampil');
    const t1 = window.setTimeout(() => setFase('pudar'), pelan ? 500 : 1500);
    const t2 = window.setTimeout(() => setFase('selesai'), pelan ? 800 : 2000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (fase === 'selesai') return null;
  return (
    <div
      aria-hidden
      onClick={() => setFase('selesai')}
      className="tim-splash fixed inset-0 z-[200] flex flex-col items-center justify-center"
      style={{
        background: 'radial-gradient(circle at 50% 38%, #1d4489 0%, #0f2a5c 45%, #08173a 100%)',
        opacity: fase === 'pudar' ? 0 : 1,
        transition: 'opacity 450ms ease',
      }}
    >
      <style>{`
        @keyframes timPop { 0% { transform: scale(.55); opacity: 0 } 60% { transform: scale(1.06); opacity: 1 } 100% { transform: scale(1) } }
        @keyframes timShine { 0% { transform: translateX(-140%) rotate(20deg) } 100% { transform: translateX(240%) rotate(20deg) } }
        @keyframes timUp { from { transform: translateY(14px); opacity: 0 } to { transform: none; opacity: 1 } }
        @keyframes timDot { 0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 } }
        .tim-splash .logo { animation: timPop 700ms cubic-bezier(.2,.9,.3,1.2) both }
        .tim-splash .kilau { animation: timShine 900ms 550ms ease-in-out both }
        .tim-splash .teks { animation: timUp 500ms 450ms ease-out both }
        .tim-splash .dot { animation: timDot 1s infinite both }
        @media (prefers-reduced-motion: reduce) { .tim-splash * { animation: none !important } }
      `}</style>
      <div className="logo relative h-36 w-36 overflow-hidden rounded-[34px] shadow-[0_20px_60px_rgba(0,0,0,.45)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/ikon/tim-512.png" alt="" className="h-full w-full" />
        <span className="kilau pointer-events-none absolute inset-y-[-20%] left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
      </div>
      <p className="teks mt-6 text-[22px] font-black tracking-wide text-white">Leosiqra Tim</p>
      <p className="teks mt-1 text-[13px] font-semibold text-[#9ad4ff]">{tr('Kerja tim, catatan rapi')}</p>
      <div className="mt-8 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="dot h-1.5 w-1.5 rounded-full bg-white/80" style={{ animationDelay: `${i * 160}ms` }} />
        ))}
      </div>
    </div>
  );
}
