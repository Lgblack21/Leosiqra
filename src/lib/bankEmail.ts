export const BANK_EMAIL: { nama: string; domain: string[] }[] = [
  { nama: 'BCA', domain: ['bca.co.id', 'klikbca.com'] },
  { nama: 'Mandiri', domain: ['bankmandiri.co.id'] },
  { nama: 'BRI', domain: ['bri.co.id'] },
  { nama: 'BNI', domain: ['bni.co.id'] },
  { nama: 'BSI', domain: ['bankbsi.co.id'] },
  { nama: 'BTN', domain: ['btn.co.id'] },
  { nama: 'CIMB Niaga', domain: ['cimbniaga.co.id'] },
  { nama: 'Permata', domain: ['permatabank.co.id'] },
  { nama: 'Danamon', domain: ['danamon.co.id'] },
  { nama: 'OCBC', domain: ['ocbc.id'] },
  { nama: 'Jago', domain: ['jago.com'] },
  { nama: 'SeaBank', domain: ['seabank.co.id'] },
  { nama: 'Jenius', domain: ['jenius.com'] },
  { nama: 'GoPay', domain: ['go-pay.co.id', 'gopay.co.id'] },
  { nama: 'OVO', domain: ['ovo.co.id', 'ovo.id'] },
  { nama: 'DANA', domain: ['dana.id'] },
];

export const bankDariEmail = (alamat: string): string | null => {
  const domain = alamat.toLowerCase().split('@').pop() ?? '';
  return BANK_EMAIL.find((b) => b.domain.some((d) => domain === d || domain.endsWith(`.${d}`)))?.nama ?? null;
};

const APLIKASI_BANK: [RegExp, string][] = [
  [/^bca\b|\bmybca\b/i, 'BCA'],
  [/\blivin\b|\bmandiri\b/i, 'Mandiri'],
  [/\bbrimo\b|\bbri\b/i, 'BRI'],
  [/\bwondr\b|\bbni\b/i, 'BNI'],
  [/\bbyond\b|\bbsi\b/i, 'BSI'],
  [/\bbtn\b/i, 'BTN'],
  [/\bocto\b|\bcimb\b/i, 'CIMB Niaga'],
  [/\bpermata/i, 'Permata'],
  [/\bdanamon\b|\bd-bank\b/i, 'Danamon'],
  [/\bocbc\b/i, 'OCBC'],
  [/\bjago\b/i, 'Jago'],
  [/\bseabank\b/i, 'SeaBank'],
  [/\bjenius\b/i, 'Jenius'],
  [/\bgopay\b|^gojek$/i, 'GoPay'],
  [/^ovo\b/i, 'OVO'],
  [/^dana\b/i, 'DANA'],
];

export const bankDariAplikasi = (nama: string): string | null => {
  const cocok = APLIKASI_BANK.filter(([re]) => re.test(nama.trim()));
  return cocok.length === 1 ? cocok[0][1] : null;
};
