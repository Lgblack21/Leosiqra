'use client';

import { useEffect } from 'react';
import { pasangBerkasAsli, setPesanBerkas } from '@/lib/berkas';
import { useTeks } from '@/lib/bahasa/teks';

export default function AplikasiAsli() {
  const { tr } = useTeks();
  useEffect(() => {
    setPesanBerkas(tr('Tersimpan di HP'), tr('Berkas gagal disimpan. Coba lagi.'));
    pasangBerkasAsli();
  }, [tr]);
  return null;
}
