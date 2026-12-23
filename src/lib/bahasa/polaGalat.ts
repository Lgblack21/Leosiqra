// Pesan galat server yang memuat nama/angka, jadi tidak bisa dicari utuh di KAMUS. Urutan: [id, en, zh].
// `{a}` menangkap bagian yang berubah dan disalin apa adanya. Diunduh bersama kamus (lihat teks.ts).
// Kalimat yang lebih khusus ditaruh lebih dulu.
const POLA: [string, string, string][] = [
  [
    'Batas baca AI hari ini ({a} halaman/gambar) sudah habis. Coba lagi besok, atau pakai CSV/Excel.',
    "Today's AI reading limit ({a} pages/images) is used up. Try again tomorrow, or use CSV/Excel.",
    '今天的 AI 读取次数（{a} 页/图）已用完。请明天再试，或使用 CSV/Excel。',
  ],
  [
    'Batas pindai kartu hari ini ({a}) sudah habis. Isi manual dulu ya.',
    "Today's card scan limit ({a}) is used up. Please fill it in yourself for now.",
    '今天的扫卡次数（{a}）已用完。请先手动填写。',
  ],
  [
    'Batas taksir harga hari ini ({a}) sudah habis. Coba lagi besok.',
    "Today's price estimate limit ({a}) is used up. Try again tomorrow.",
    '今天的估价次数（{a}）已用完。请明天再试。',
  ],
  [
    'Jatah gratis bulan ini habis. Ilustrasi {a} — saldo LSQ-mu belum cukup. Top up di Profil › Leosiqra Coin.',
    "This month's free quota is used up. An illustration costs {a} and you don't have enough LSQ. Top up in Profile › Leosiqra Coin.",
    '本月免费额度已用完。一张插图需要 {a}，你的 LSQ 余额不足。请在“个人资料 › Leosiqra Coin”中充值。',
  ],
  [
    'Ilustrasi {a} — saldo LSQ-mu belum cukup. Top up di Profil › Leosiqra Coin.',
    "An illustration costs {a} and you don't have enough LSQ. Top up in Profile › Leosiqra Coin.",
    '一张插图需要 {a}，你的 LSQ 余额不足。请在“个人资料 › Leosiqra Coin”中充值。',
  ],
  [
    'Jatah gratis hari ini ({a}) habis. Analisis berikutnya {b} — saldo LSQ-mu belum cukup. Top up di Profil › Leosiqra Coin.',
    "Today's free quota ({a}) is used up. The next analysis costs {b} and you don't have enough LSQ. Top up in Profile › Leosiqra Coin.",
    '今天的免费次数（{a}）已用完。下一次分析需要 {b}，你的 LSQ 余额不足。请在“个人资料 › Leosiqra Coin”中充值。',
  ],
  [
    'Saldo LSQ-mu belum cukup (butuh {a}). Top up di Profil › Leosiqra Coin.',
    "You don't have enough LSQ (you need {a}). Top up in Profile › Leosiqra Coin.",
    'LSQ 余额不足（需要 {a}）。请在“个人资料 › Leosiqra Coin”中充值。',
  ],
  ['Saldo LSQ belum cukup — butuh {a}.', 'Not enough LSQ. You need {a}.', 'LSQ 余额不足，需要 {a}。'],
  [
    'Saldo {a} cuma {b}. Kas tunai tidak bisa minus — pakai kas lain atau setor modal dulu.',
    "{a} only has {b}. Cash can't go below zero. Use another cash account or add capital first.",
    '{a} 只有 {b}。现金不能为负。请使用其他现金账户，或先投入资金。',
  ],
  [
    'Saldo {a} cuma {b}. Kas tunai tidak bisa minus — bayar dari kas lain.',
    "{a} only has {b}. Cash can't go below zero. Pay from another cash account.",
    '{a} 只有 {b}。现金不能为负。请从其他现金账户付款。',
  ],
  [
    'Saldo {a} cuma {b}. Kas tunai tidak bisa minus — kalau ada penjualan yang belum dicatat, catat dulu.',
    "{a} only has {b}. Cash can't go below zero. If there are unrecorded sales, record them first.",
    '{a} 只有 {b}。现金不能为负。如有未记录的销售，请先记录。',
  ],
  [
    'Saldo {a} cuma {b}. Kas tunai tidak bisa minus — catat dari kas lain, atau catat dulu penjualan yang belum tercatat.',
    "{a} only has {b}. Cash can't go below zero. Record it from another cash account, or record missing sales first.",
    '{a} 只有 {b}。现金不能为负。请从其他现金账户记录，或先补记销售。',
  ],
  [
    'Saldo {a} cuma {b}. Kas tunai tidak bisa minus.',
    "{a} only has {b}. Cash can't go below zero.",
    '{a} 只有 {b}。现金不能为负。',
  ],
  [
    'Saldo {a} kurang untuk mengembalikan DP ({b}). Pilih tahan DP, atau tambah kas dulu.',
    "{a} doesn't have enough to refund the down payment ({b}). Keep the down payment, or add cash first.",
    '{a} 余额不足以退还定金（{b}）。请选择保留定金，或先增加现金。',
  ],
  [
    'DP melebihi total pesanan. Sisa yang bisa dibayar {a}.',
    'The down payment is more than the order total. {a} can still be paid.',
    '定金超过订单总额。还可支付 {a}。',
  ],
  [
    'Melebihi sisa bon. Sisanya {a}.',
    "That's more than what's left on the tab. {a} is left.",
    '超过赊账余额。剩余 {a}。',
  ],
  [
    'Melebihi sisa penjualan ini ({a}).',
    "That's more than what's left of this sale ({a}).",
    '超过该销售的剩余金额（{a}）。',
  ],
  [
    'Melebihi sisa pesanan. Sisanya {a}.',
    "That's more than what's left on the order. {a} is left.",
    '超过订单余额。剩余 {a}。',
  ],
  [
    'Melebihi sisa utang. Sisanya {a}.',
    "That's more than what's left of the debt. {a} is left.",
    '超过欠款余额。剩余 {a}。',
  ],
  ['{a} yang bisa diretur tinggal {b}.', 'Only {b} of {a} can still be returned.', '{a} 只能再退 {b} 件。'],
  ['{a} sudah ada di daftar pelanggan.', '{a} is already in the customer list.', '{a} 已在顾客列表中。'],
  [
    'Sudah ada pelanggan bernama {a}. Gabungkan riwayat keduanya?',
    "There's already a customer named {a}. Merge their histories?",
    '已有名为 {a} 的顾客。要合并两者的记录吗？',
  ],
  [
    'Ada username yang bentrok, ganti salah satunya dulu: {a}',
    'Some usernames clash. Change one of them first: {a}',
    '用户名冲突，请先更改其中一个：{a}',
  ],
  [
    'Bahan "{a}" sudah ada, atau sudah {b} bahan.',
    'The ingredient "{a}" already exists, or you already have {b} ingredients.',
    '原料“{a}”已存在，或已达到 {b} 种原料。',
  ],
  [
    'Catatan ini memakai kas "{a}" yang sudah dihapus, jadi tidak bisa dihapus. Catat koreksinya sebagai catatan baru.',
    'This entry uses the deleted cash account "{a}", so it can\'t be deleted. Record the correction as a new entry.',
    '该记录使用已删除的现金账户“{a}”，因此无法删除。请新增一条记录进行更正。',
  ],
  [
    'Tutup kasir ini memindahkan uang ke kas "{a}" yang sudah dihapus, jadi tidak bisa dihapus.',
    'This register closing moved money to the deleted cash account "{a}", so it can\'t be deleted.',
    '该收银结算已将钱转入已删除的现金账户“{a}”，因此无法删除。',
  ],
  ['Data belum lengkap: {a}.', 'Some data is missing: {a}.', '数据不完整：{a}。'],
  [
    'Dompet ini sudah penuh (maks {a} anggota untuk paket pemiliknya).',
    "This wallet is full (max {a} members on the owner's plan).",
    '该钱包成员已满（所有者套餐最多 {a} 名成员）。',
  ],
  [
    'Ingatan asisten tidak valid (maks {a} karakter per kolom).',
    "The assistant memory isn't valid (max {a} characters per field).",
    '助手记忆无效（每栏最多 {a} 个字符）。',
  ],
  [
    'Isi uang yang dipegang {a} dengan angka.',
    'Enter the money held by {a} as a number.',
    '请用数字填写 {a} 持有的金额。',
  ],
  ['Yang tercatat dipegang {a} cuma {b}.', 'Only {b} is recorded as held by {a}.', '记录显示 {a} 只持有 {b}。'],
  ['Jumlah melebihi yang dimiliki ({a}).', "That's more than you own ({a}).", '数量超过持有量（{a}）。'],
  ['Ketik persis "{a}" untuk konfirmasi.', 'Type exactly "{a}" to confirm.', '请准确输入“{a}”以确认。'],
  [
    'Maksimal {a} kanvas. Hapus yang tidak dipakai dulu.',
    "At most {a} boards. Delete ones you don't use first.",
    '最多 {a} 个画布。请先删除不用的。',
  ],
  ['Maksimal {a} koleksi.', 'At most {a} collection items.', '最多 {a} 件收藏。'],
  ['Maksimal {a} pelanggan tersimpan.', 'At most {a} saved customers.', '最多保存 {a} 位顾客。'],
  ['Maksimal {a} kebiasaan aktif.', 'At most {a} active habits.', '最多 {a} 个有效习惯。'],
  ['Maksimal {a} barang.', 'At most {a} items.', '最多 {a} 件物品。'],
  [
    'Maksimal {a} token aktif. Cabut token lama dulu.',
    'At most {a} active tokens. Revoke an old one first.',
    '最多 {a} 个有效令牌。请先撤销旧令牌。',
  ],
  [
    'Maksimal {a} aplikasi AI terhubung. Putuskan yang lama di Profil → Hubungkan ke AI.',
    'At most {a} connected AI apps. Disconnect an old one in Profile → Connect to AI.',
    '最多连接 {a} 个 AI 应用。请在“个人资料 → 连接 AI”中断开旧的。',
  ],
  [
    'Maksimal {a} biaya rutin per usaha (atau sudah tersimpan).',
    'At most {a} recurring costs per business (or it is already saved).',
    '每个店铺最多 {a} 项固定费用（或已保存）。',
  ],
  ['Maksimal {a} pengingat.', 'At most {a} reminders.', '最多 {a} 个提醒。'],
  ['Maksimal {a} usaha.', 'At most {a} businesses.', '最多 {a} 个店铺。'],
  [
    'Maksimal {a} kas per usaha (atau sudah tersimpan).',
    'At most {a} cash accounts per business (or it is already saved).',
    '每个店铺最多 {a} 个现金账户（或已保存）。',
  ],
  ['Maksimal {a} orang.', 'At most {a} people.', '最多 {a} 人。'],
  ['Maksimal {a} langganan.', 'At most {a} subscriptions.', '最多 {a} 个订阅。'],
  ['Produk maksimal {a}.', 'At most {a} products.', '最多 {a} 个商品。'],
  ['Masa berlaku undangan 1–{a} hari.', 'An invite can last 1–{a} days.', '邀请有效期为 1–{a} 天。'],
  ['Masukan maksimal {a} karakter.', 'Feedback can have up to {a} characters.', '反馈最多 {a} 个字符。'],
  [
    'Nama "{a}" sudah dipakai kategori lain. Pilih nama lain.',
    'The name "{a}" is used by another category. Choose another name.',
    '名称“{a}”已被其他类别使用。请换一个名称。',
  ],
  [
    'Paket {a}-mu masih aktif. Tukar ke {b} setelah masa aktifnya habis.',
    'Your {a} plan is still active. Switch to {b} after it ends.',
    '你的 {a} 套餐仍在有效期内。到期后可换成 {b}。',
  ],
  ['Paket {a} belum tersedia.', "The {a} plan isn't available yet.", '{a} 套餐尚未开放。'],
  [
    'Tanggal tidak valid (maks hari ini, paling lama {a} hari lalu).',
    "The date isn't valid (no later than today, up to {a} days ago).",
    '日期无效（最晚今天，最早 {a} 天前）。',
  ],
];

const aman = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let siap: { re: RegExp; huruf: string[]; hasil: [string, string] }[] | null = null;
const susun = () =>
  POLA.map(([id, en, zh]) => {
    const huruf: string[] = [];
    const isi = id
      .split(/\{(\w)\}/)
      .map((bagian, i) => (i % 2 ? (huruf.push(bagian), '(.+?)') : aman(bagian)))
      .join('');
    return { re: new RegExp(`^${isi}$`), huruf, hasil: [en, zh] as [string, string] };
  });

/** Terjemahan pesan yang cocok dengan salah satu pola, atau null. `i`: 0 = en, 1 = zh. */
export const cocokkanPola = (teks: string, i: 0 | 1): string | null => {
  siap ??= susun();
  for (const { re, huruf, hasil } of siap) {
    const m = re.exec(teks);
    if (m) return hasil[i].replace(/\{(\w)\}/g, (_, h: string) => m[huruf.indexOf(h) + 1]);
  }
  return null;
};
