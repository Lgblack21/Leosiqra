'use client';

import { useEffect, useState } from 'react';
import { Delete, Fingerprint, ScanFace } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { cn } from '@/lib/utils';

// Papan PIN 6 angka ala aplikasi bank. onSelesai dipanggil begitu 6 angka terisi;
// kembalikan false (atau lempar) untuk mengosongkan & menggoyang titik-titiknya.
export function PinPad({
  onSelesai,
  sibuk,
  gelap,
  bio,
  onBio,
  reset,
}: {
  onSelesai: (pin: string) => Promise<boolean | void> | boolean | void;
  sibuk?: boolean;
  gelap?: boolean;
  bio?: 'jari' | 'wajah' | null;
  onBio?: () => void;
  /** Ganti nilainya untuk mengosongkan isian dari luar. */
  reset?: number;
}) {
  const [pin, setPin] = useState('');
  const [goyang, setGoyang] = useState(false);

  useEffect(() => {
    setPin(''); // eslint-disable-line react-hooks/set-state-in-effect
  }, [reset]);

  const tekan = async (d: string) => {
    if (sibuk || pin.length >= 6) return;
    lightTap();
    const baru = pin + d;
    setPin(baru);
    if (baru.length === 6) {
      let ok: boolean | void = undefined;
      try {
        ok = await onSelesai(baru);
      } catch {
        ok = false;
      }
      if (ok === false) {
        setGoyang(true);
        setTimeout(() => setGoyang(false), 450);
      }
      setPin('');
    }
  };

  const warnaAngka = gelap ? 'text-white active:bg-white/15' : 'text-slate-900 active:bg-slate-100';
  const BioIcon = bio === 'wajah' ? ScanFace : Fingerprint;

  return (
    <div className="flex flex-col items-center">
      <div className={cn('flex gap-3.5', goyang && 'animate-[goyang_0.4s_ease-in-out]')} aria-label={`${pin.length} dari 6 angka`}>
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-3.5 w-3.5 rounded-full border-2 transition-colors',
              gelap ? 'border-white/80' : 'border-slate-400',
              i < pin.length && (gelap ? 'bg-white' : 'bg-slate-900 border-slate-900'),
            )}
          />
        ))}
      </div>
      <div className="mt-8 grid w-full max-w-[300px] grid-cols-3 gap-y-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => tekan(d)}
            className={cn('mx-auto flex h-16 w-16 items-center justify-center rounded-full text-[26px] font-semibold', warnaAngka)}
          >
            {d}
          </button>
        ))}
        {bio && onBio ? (
          <button
            type="button"
            onClick={onBio}
            aria-label={bio === 'wajah' ? 'Pakai Face ID' : 'Pakai sidik jari'}
            className={cn('mx-auto flex h-16 w-16 items-center justify-center rounded-full', warnaAngka)}
          >
            <BioIcon size={28} />
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => tekan('0')}
          className={cn('mx-auto flex h-16 w-16 items-center justify-center rounded-full text-[26px] font-semibold', warnaAngka)}
        >
          0
        </button>
        <button
          type="button"
          onClick={() => setPin((p) => p.slice(0, -1))}
          aria-label="Hapus"
          className={cn('mx-auto flex h-16 w-16 items-center justify-center rounded-full', warnaAngka)}
        >
          <Delete size={24} />
        </button>
      </div>
    </div>
  );
}
