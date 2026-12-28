export const LSQ_NAME = 'Leosiqra Coin';
export const LSQ_SYMBOL = 'LSQ';
export const LSQ_IDR = 1;

export const formatLsq = (n: number) => `${Math.round(n).toLocaleString('id-ID')} ${LSQ_SYMBOL}`;

export const LSQ_RULE = `1 ${LSQ_SYMBOL} = Rp${LSQ_IDR} · tidak bisa dicairkan atau dikirim ke akun lain`;
