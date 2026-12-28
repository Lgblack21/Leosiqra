export const TEXT_SIZE_KEY = 'leosiqra-teks';
export const TEXT_SIZE_BOOT = `try{var t=localStorage.getItem('${TEXT_SIZE_KEY}');if(t==='kecil'||t==='besar')document.documentElement.setAttribute('data-teks',t)}catch(e){}`;
