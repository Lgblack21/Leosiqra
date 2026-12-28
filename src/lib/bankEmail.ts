// Domain email resmi bank & e-wallet, dipakai Worker (nama pengirim) dan layar pengaturan
// (filter penerusan Gmail). `nama` memakai kata yang biasa ada di nama rekening user.
// Alamat pengirim persisnya bisa berubah, jadi yang dicocokkan domainnya saja.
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
