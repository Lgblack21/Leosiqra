import { useEffect, useRef } from 'react';

const tumpukan: { tutup: () => void }[] = [];

export function useTombolKembali(aktif: boolean, tutup: () => void) {
  const terbaru = useRef(tutup);
  useEffect(() => {
    terbaru.current = tutup;
  }, [tutup]);
  useEffect(() => {
    if (!aktif) return;
    const isi = { tutup: () => terbaru.current() };
    tumpukan.push(isi);
    return () => {
      const i = tumpukan.indexOf(isi);
      if (i >= 0) tumpukan.splice(i, 1);
    };
  }, [aktif]);
}

const jendelaTerbuka = () =>
  [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].filter((el) => el.getClientRects().length > 0);

export function tanganiTombolKembali(mundur: () => void) {
  const atas = tumpukan[tumpukan.length - 1];
  if (atas) {
    atas.tutup();
    return;
  }
  const jendela = jendelaTerbuka();
  if (jendela.length === 0) {
    mundur();
    return;
  }
  const alamat = window.location.href;
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
  setTimeout(() => {
    if (window.location.href !== alamat) return;
    const sisa = jendelaTerbuka();
    if (jendela.every((el) => sisa.includes(el))) mundur();
  }, 450);
}
