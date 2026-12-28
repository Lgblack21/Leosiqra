import { institutionDomain } from '@/lib/indonesianBanks';

const WARNA: Record<string, [string, string]> = {
  'bca.co.id': ['#1267b8', '#062f63'],
  'bankmandiri.co.id': ['#0b4a86', '#062445'],
  'bri.co.id': ['#0a5fb0', '#053463'],
  'bni.co.id': ['#0b7f8a', '#07474f'],
  'cimbniaga.co.id': ['#b5121f', '#5e0710'],
  'danamon.co.id': ['#d9731a', '#8a3c06'],
  'permatabank.com': ['#2f7d43', '#123f20'],
  'jenius.com': ['#0e8fc4', '#0a4a78'],
  'ocbc.id': ['#cf2028', '#6d0a10'],
  'maybank.co.id': ['#a87a00', '#4a3500'],
  'btn.co.id': ['#0c5aa6', '#062b57'],
  'jago.com': ['#d9700a', '#8f3b05'],
  'seabank.co.id': ['#dd5a1c', '#8c2f08'],
  'allobank.com': ['#c98a00', '#6e4700'],
  'dbs.com': ['#c4161c', '#4f0709'],
  'hsbc.co.id': ['#b8121b', '#3f0609'],
  'uob.co.id': ['#0d3a7d', '#061d42'],
  'bankbsi.co.id': ['#0b8f88', '#064c49'],
  'krom.id': ['#5b3df0', '#2a1690'],
  'blubybcadigital.id': ['#0a93c9', '#075480'],
  'gojek.com': ['#0790b3', '#045067'],
  'ovo.id': ['#5b2d95', '#2e1252'],
  'dana.id': ['#1279d8', '#08457f'],
  'shopeepay.co.id': ['#dc4a28', '#8d2510'],
  'linkaja.id': ['#d01f26', '#720a0f'],
  'flip.id': ['#e0662a', '#8f3510'],
  'paypal.com': ['#0b3f94', '#061f4c'],
  'wise.com': ['#2e6b1f', '#12330b'],
  'revolut.com': ['#3a4252', '#12151c'],
};

export function warnaKartuBank(nama: string, jenis: string): string | undefined {
  const domain = institutionDomain(nama, jenis);
  const warna = domain ? WARNA[domain] : undefined;
  return warna && `linear-gradient(135deg, ${warna[0]}, ${warna[1]})`;
}
