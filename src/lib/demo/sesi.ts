import { MEMBER_SEGMENT_PATTERN } from '../memberRoutes';

export const KUNCI_DEMO = 'leosiqra_demo';
export const KUNCI_LOKAL = 'leosiqra_demo_lokal';
export const KUNCI_SESI = 'leosiqra_demo_sesi';
const POLA_DEMO = `^\\/(${MEMBER_SEGMENT_PATTERN}|app|olahragaku|input\\-cepat)(\\/|$)`;

export const ruteDemo = (path: string) => new RegExp(POLA_DEMO).test(path);

const BUANG_DATA = `var r=indexedDB.open('leosiqra-demo');r.onupgradeneeded=function(){r.transaction.abort()};r.onsuccess=function(){try{r.result.transaction('sesi','readwrite').objectStore('sesi').delete(d)}catch(e){}r.result.close()}`;

export const DEMO_BOOT = `try{var d=sessionStorage.getItem('${KUNCI_DEMO}');if(d){if(/${POLA_DEMO}/.test(location.pathname))document.write('<script src="/demo/pasang.js"><\\/script>');else{['${KUNCI_DEMO}','${KUNCI_LOKAL}','${KUNCI_SESI}'].forEach(function(k){sessionStorage.removeItem(k)});${BUANG_DATA}}}}catch(e){}`;

export type KendaliDemo = {
  siap: Promise<void>;
  keluar: (tujuan?: string) => void;
};

declare global {
  interface Window {
    __demoLeosiqra?: KendaliDemo;
  }
}

export const mulaiDemo = (tujuan: string) => {
  sessionStorage.setItem(KUNCI_DEMO, crypto.randomUUID());
  window.location.assign(tujuan);
};
