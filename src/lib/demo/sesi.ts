import { MEMBER_SEGMENT_PATTERN } from '../memberRoutes';

// Mode demo: aplikasi asli dijalankan dengan server & database sementara di browser pengunjung
// (public/demo/*, dirakit dari src/demo). Penandanya hidup di sessionStorage tab ini saja.
export const KUNCI_DEMO = 'leosiqra_demo';
export const KUNCI_LOKAL = 'leosiqra_demo_lokal';
export const KUNCI_SESI = 'leosiqra_demo_sesi';
const POLA_DEMO = `^\\/(${MEMBER_SEGMENT_PATTERN}|app|olahragaku|input\\-cepat)(\\/|$)`;

export const ruteDemo = (path: string) => new RegExp(POLA_DEMO).test(path);

// Hapus salinan data milik tab ini. Kalau databasenya belum pernah ada, pembuatannya dibatalkan lagi.
const BUANG_DATA = `var r=indexedDB.open('leosiqra-demo');r.onupgradeneeded=function(){r.transaction.abort()};r.onsuccess=function(){try{r.result.transaction('sesi','readwrite').objectStore('sesi').delete(d)}catch(e){}r.result.close()}`;

/**
 * Skrip sebaris di <head>, sebelum skrip lain: di halaman aplikasi, pasang server demo dulu.
 * Di luar aplikasi (beranda, masuk, daftar) demo dianggap selesai dan datanya dibuang.
 */
export const DEMO_BOOT = `try{var d=sessionStorage.getItem('${KUNCI_DEMO}');if(d){if(/${POLA_DEMO}/.test(location.pathname))document.write('<script src="/demo/pasang.js"><\\/script>');else{['${KUNCI_DEMO}','${KUNCI_LOKAL}','${KUNCI_SESI}'].forEach(function(k){sessionStorage.removeItem(k)});${BUANG_DATA}}}}catch(e){}`;

export type KendaliDemo = {
  /** Selesai menyiapkan data. */
  siap: Promise<void>;
  /** Hapus data demo lalu buka halaman lain. */
  keluar: (tujuan?: string) => void;
};

declare global {
  interface Window {
    __demoLeosiqra?: KendaliDemo;
  }
}

/** Mulai demo baru, lalu buka halaman tujuan. Pindah halaman penuh supaya server demo terpasang lebih dulu. */
export const mulaiDemo = (tujuan: string) => {
  sessionStorage.setItem(KUNCI_DEMO, crypto.randomUUID());
  window.location.assign(tujuan);
};
