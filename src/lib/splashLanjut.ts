const KUNCI = 'leosiqra:splash-lanjut';

export function teruskanSplash() {
  try {
    sessionStorage.setItem(KUNCI, '1');
  } catch {
  }
}

export const akhiriSplash = () => document.documentElement.removeAttribute('data-splash');

export const SPLASH_BOOT = `try{if(sessionStorage.getItem('${KUNCI}')){sessionStorage.removeItem('${KUNCI}');if(!/^\\/app(\\/|$)/.test(location.pathname))document.documentElement.setAttribute('data-splash','')}}catch(e){}`;
