const KODE_BIASA =
  '(?!\\s+(?:transaksi|referensi|ref|pembayaran|bayar|booking|pesanan|merchant|toko|bank|voucher|promo|swift|billing|va|pelanggan|reference)\\b)';
const RAHASIA = new RegExp(
  [
    '(?<!\\p{L})o[ .-]?t[ .-]?p(?!\\p{L})|\\bm-?token\\b|\\btac\\b|passcode|one[- ]?time (?:password|pin|code)',
    '\\bkode (?:verifikasi|otorisasi|otentikasi|autentikasi|rahasia|akses|aktivasi|keamanan|masuk|login)\\b|(?:verification|security|login|access) code',
    `\\b(?:kode|code)\\b${KODE_BIASA}[^\\n]{0,40}?(?<![\\d.,])\\d{4,8}(?![\\d.,]*\\d)`,
    `(?<![\\d.,])\\d{4,8}\\b[^\\n\\d]{0,30}\\b(?:kode|code)\\b${KODE_BIASA}`,
    '\\bpin\\s*[:=]?\\s*\\d{4,6}\\b',
  ].join('|'),
  'iu',
);
export const berisiKodeRahasia = (teks: string) => RAHASIA.test(teks);

const PAKET_PRIBADI =
  /^(?:com\.google\.android\.(?:apps\.messaging|apps\.authenticator2|gm|gm\.lite|dialer|gms)|com\.samsung\.android\.(?:messaging|dialer|email\.provider)|com\.android\.(?:mms|messaging|phone|dialer|email)|com\.coloros\.mms|com\.oneplus\.mms|com\.truecaller|com\.whatsapp(?:\.w4b)?|org\.telegram\.messenger(?:\.web)?|jp\.naver\.line\.android|com\.facebook\.(?:orca|mlite)|com\.instagram\.android|com\.discord|org\.thoughtcrime\.securesms|com\.microsoft\.office\.outlook|com\.yahoo\.mobile\.client\.android\.mail|com\.azure\.authenticator|com\.authy\.authy)$/;
const NAMA_PRIBADI =
  /\b(?:sms|mms|messag\w*|messenger|pesan|perpesanan|whatsapp|telegram|authenticator|otp|e-?mail|gmail|outlook)\b|autentikator/i;
export const aplikasiPribadi = (paket: string, nama: string) => PAKET_PRIBADI.test(paket) || NAMA_PRIBADI.test(nama);
