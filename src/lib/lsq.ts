// Leosiqra Coin (LSQ) — satu-satunya mata uang di dalam aplikasi.
// Koin tertutup: dibeli lewat transfer bank dengan kurs tetap 1 LSQ = Rp1, dipakai
// untuk fitur Leosiqra. Tidak bisa dicairkan ke rupiah, tidak bisa dikirim ke akun
// lain, dan nilainya tidak naik-turun. Saldo & harga selalu dari server
// (/api/member/coins) — klien hanya menampilkan.

export const LSQ_NAME = 'Leosiqra Coin';
export const LSQ_SYMBOL = 'LSQ';
export const LSQ_IDR = 1;

/** 12500 → "12.500 LSQ" */
export const formatLsq = (n: number) => `${Math.round(n).toLocaleString('id-ID')} ${LSQ_SYMBOL}`;

/** Kalimat aturan pendek, dipakai di beberapa tempat supaya selalu sama. */
export const LSQ_RULE = `1 ${LSQ_SYMBOL} = Rp${LSQ_IDR} · tidak bisa dicairkan atau dikirim ke akun lain`;
