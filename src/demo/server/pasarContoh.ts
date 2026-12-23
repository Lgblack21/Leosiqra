import { L } from './bahasa';

// Pengganti layanan yang tidak bisa dipanggil langsung dari browser. Angkanya contoh, bukan harga hari ini.
const SAHAM: Record<string, [nama: string, harga: number, kemarin: number]> = {
  BBCA: ['Bank Central Asia Tbk.', 9_500, 9_425],
  BBRI: ['Bank Rakyat Indonesia Tbk.', 4_120, 4_150],
  BMRI: ['Bank Mandiri Tbk.', 5_050, 5_000],
  BBNI: ['Bank Negara Indonesia Tbk.', 4_380, 4_340],
  TLKM: ['Telkom Indonesia Tbk.', 3_040, 3_010],
  ASII: ['Astra International Tbk.', 5_175, 5_200],
  UNVR: ['Unilever Indonesia Tbk.', 1_840, 1_825],
  ICBP: ['Indofood CBP Sukses Makmur Tbk.', 10_250, 10_200],
  GOTO: ['GoTo Gojek Tokopedia Tbk.', 66, 65],
  ANTM: ['Aneka Tambang Tbk.', 2_420, 2_380],
};

export const sahamContoh = (url: URL): unknown => {
  if (url.pathname.includes('/finance/search')) {
    const q = (url.searchParams.get('q') ?? '').toLowerCase();
    return {
      quotes: Object.entries(SAHAM)
        .filter(([kode, [nama]]) => `${kode} ${nama}`.toLowerCase().includes(q))
        .map(([kode, [nama]]) => ({ symbol: `${kode}.JK`, longname: nama, quoteType: 'EQUITY', exchDisp: 'Jakarta' })),
    };
  }
  const isi = SAHAM[decodeURIComponent(url.pathname.split('/').pop() ?? '').replace('.JK', '')];
  return isi && { chart: { result: [{ meta: { currency: 'IDR', regularMarketPrice: isi[1], chartPreviousClose: isi[2] } }] } };
};

// Cadangan kalau CoinGecko tidak menjawab, supaya nilai investasi contoh tidak anjlok ke nol.
const KRIPTO: Record<string, [simbol: string, usd: number, perubahan: number]> = {
  bitcoin: ['btc', 98_000, 0.8],
  ethereum: ['eth', 3_400, -0.4],
  solana: ['sol', 190, 1.1],
  'pax-gold': ['paxg', 2_700, 0.2],
};
const USD_IDR = 16_300;

export const kriptoContoh = (url: URL) => {
  const minta = (url.searchParams.get('ids') ?? url.searchParams.get('symbols') ?? '').toLowerCase().split(',');
  const mata = (url.searchParams.get('vs_currencies') ?? 'usd').split(',');
  return Object.fromEntries(
    Object.entries(KRIPTO).flatMap(([id, [simbol, usd, ubah]]) => {
      const kunci = minta.find((m) => m === id || m === simbol);
      if (!kunci) return [];
      return [[kunci, Object.fromEntries(mata.flatMap((m) => [[m, m === 'idr' ? usd * USD_IDR : usd], [`${m}_24h_change`, ubah]]))]];
    }),
  );
};

export const beritaContoh = () => {
  const judul = [
    [L('Contoh: inflasi bulan ini turun, harga pangan lebih stabil', 'Sample: inflasi eases this month, food prices steadier', '示例：本月通胀 inflasi 回落，食品价格更稳'), 'inflasi, harga pangan, daya beli'],
    [L('Contoh: BI tahan suku bunga, cicilan KPR belum berubah', 'Sample: BI holds rates (suku bunga), mortgages unchanged', '示例：央行维持利率 suku bunga，房贷不变'), 'suku bunga BI, KPR, cicilan'],
    [L('Contoh: harga emas naik tipis pekan ini', 'Sample: gold (harga emas) edges up this week', '示例：本周金价 harga emas 小幅上涨'), 'harga emas Antam'],
    [L('Contoh: waspada pinjol ilegal, cek izin OJK dulu', 'Sample: beware illegal lenders (pinjol ilegal), check OJK first', '示例：警惕非法网贷 pinjol ilegal，先查 OJK 许可'), 'pinjol ilegal, OJK, penipuan'],
  ];
  const item = judul.map(
    ([t, isi], i) =>
      `<item><title>${t}</title><link>https://www.leosiqra.com/artikel?contoh=${i + 1}</link><description>${isi}. ${L('Berita contoh untuk demo.', 'Sample news for the demo.', '演示用示例新闻。')}</description><pubDate>${new Date(Date.now() - (i * 9 + 2) * 3600_000).toUTCString()}</pubDate></item>`,
  );
  return `<rss><channel>${item.join('')}</channel></rss>`;
};
