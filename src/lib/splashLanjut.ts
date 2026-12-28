// Tablet: /app dialihkan ke web member dengan muat halaman penuh. Supaya tidak ada layar kosong di antaranya,
// /app menitip tanda di sessionStorage; skrip <head> halaman berikutnya memasang data-splash di <html>
// sehingga splash yang sama (sudah ada di HTML statis kerangka member) langsung tampil sampai halaman siap.
// Tanda dipakai sekali. Tanpa tanda, splash itu tersembunyi (globals.css › .splash-lanjut). Aman diimpor server.
const KUNCI = 'leosiqra:splash-lanjut';

export function teruskanSplash() {
  try {
    sessionStorage.setItem(KUNCI, '1');
  } catch {
    /* penyimpanan diblokir — tampil kosong sebentar seperti biasa */
  }
}

export const akhiriSplash = () => document.documentElement.removeAttribute('data-splash');

export const SPLASH_BOOT = `try{if(sessionStorage.getItem('${KUNCI}')){sessionStorage.removeItem('${KUNCI}');if(!/^\\/app(\\/|$)/.test(location.pathname))document.documentElement.setAttribute('data-splash','')}}catch(e){}`;
