import { buatPencocok, type Pola } from './polaInti';

// Judul & isi notifikasi yang ditulis Worker (push + riwayat lonceng). Yang disimpan di tabel notifications
// tetap bahasa Indonesia: push diterjemahkan saat dikirim, riwayat saat tampil, jadi ganti bahasa berlaku
// juga untuk notifikasi lama. Mengubah kalimat notifikasi di Worker = ubah juga barisnya di sini.
// Kalimat yang lebih khusus ditaruh lebih dulu.
const TETAP: Pola[] = [
  // Email bank yang diteruskan
  ['Konfirmasi penerusan email', 'Confirm email forwarding', '确认邮件转发'],
  ['Sambungan aplikasi lama dihentikan', 'Old app connections have ended', '旧的应用连接已停用'],
  [
    'Sisa masa aktifmu dikembalikan: {a}. Kalender, Sheets, dan email bank sekarang punya cara baru tanpa pihak ketiga.',
    'Your unused days were refunded: {a}. Calendar, Sheets, and bank email now work in a new way without a third party.',
    '未使用的天数已退还：{a}。日历、Sheets 和银行邮件现在采用无需第三方的新方式。',
  ],
  [
    'Kalender, Sheets, dan email bank sekarang punya cara baru tanpa pihak ketiga.',
    'Calendar, Sheets, and bank email now work in a new way without a third party.',
    '日历、Sheets 和银行邮件现在采用无需第三方的新方式。',
  ],
  [
    'Gmail minta konfirmasi. Buka Notifikasi & email bank untuk menyelesaikan.',
    'Gmail needs confirmation. Open Bank notifications & email to finish.',
    'Gmail 需要确认。请打开“银行通知与邮件”完成设置。',
  ],
  // Nama lama, masih ada di riwayat notifikasi.
  [
    'Gmail minta konfirmasi. Buka Pembaca Notifikasi untuk menyelesaikan.',
    'Gmail needs confirmation. Open Notification Reader to finish.',
    'Gmail 需要确认。请打开“通知读取”完成设置。',
  ],
  ['Transaksi baru dari email', 'New transaction from email', '来自邮件的新交易'],
  [
    'Masuk {a} ({b}). Simpan atau tolak di Kotak Masuk.',
    'In {a} ({b}). Save or reject it in the Inbox.',
    '收入 {a}（{b}）。请在收件箱中保存或拒绝。',
  ],
  [
    'Keluar {a} ({b}). Simpan atau tolak di Kotak Masuk.',
    'Out {a} ({b}). Save or reject it in the Inbox.',
    '支出 {a}（{b}）。请在收件箱中保存或拒绝。',
  ],
  ['Buka Kotak Masuk untuk melengkapi catatannya.', 'Open the Inbox to complete the record.', '请打开收件箱补全记录。'],
  // Keamanan
  ['Akunmu masuk di HP lain', 'Your account was logged in on another phone', '你的账户在另一部手机上登录'],
  [
    '{alat}. Bukan kamu? Segera ganti kata sandi.',
    '{alat}. Not you? Change your password right away.',
    '{alat}。不是你？请立即更改密码。',
  ],
  ['Admin membuka izin masuk di HP baru', 'An admin allowed login on a new phone', '管理员已允许在新手机上登录'],
  [
    'Berlaku 30 menit. Bukan kamu yang minta? Balas WA admin sekarang.',
    "Valid for 30 minutes. Didn't ask for this? Reply to the admin on WhatsApp now.",
    '30 分钟内有效。不是你申请的？请立即在 WhatsApp 上回复管理员。',
  ],
  ['Login Baru Terdeteksi', 'New Login Detected', '检测到新的登录'],
  ['{alat} · {jam} WIB', '{alat} · {jam} WIB', '{alat} · {jam} WIB'],
  [
    'Ada yang mau memakai akunmu di HP lain',
    'Someone wants to use your account on another phone',
    '有人想在另一部手机上使用你的账户',
  ],
  ['Ada yang mau masuk ke akunmu', 'Someone wants to log in to your account', '有人想登录你的账户'],
  [
    '{alat} · {b}. Buka Leosiqra untuk mengizinkan atau menolak.',
    '{alat} · {b}. Open Leosiqra to allow or deny it.',
    '{alat} · {b}。请打开 Leosiqra 允许或拒绝。',
  ],
  [
    '{alat}. Buka Leosiqra untuk mengizinkan atau menolak.',
    '{alat}. Open Leosiqra to allow or deny it.',
    '{alat}。请打开 Leosiqra 允许或拒绝。',
  ],
  // Aplikasi & paket
  ['{a} segera nonaktif', '{a} will turn off soon', '{a} 即将停用'],
  [
    'Aktivasi habis 3 hari lagi. Perpanjang {a} hari dengan {b} LSQ.',
    'Activation ends in 3 days. Extend by {a} days for {b} LSQ.',
    '激活将在 3 天后到期。用 {b} LSQ 可延长 {a} 天。',
  ],
  ['⏳ Paket {a} kamu habis {waktu}', '⏳ Your {a} plan ends {waktu}', '⏳ 你的 {a} 套餐{waktu}到期'],
  ['⏳ Masa coba gratis habis {waktu}', '⏳ Your free trial ends {waktu}', '⏳ 免费试用{waktu}到期'],
  [
    'Perpanjang atau tukar Leosiqra Coin (LSQ) supaya fiturnya tetap jalan.',
    'Renew or use Leosiqra Coin (LSQ) to keep the features running.',
    '请续费或使用 Leosiqra Coin（LSQ），以继续使用功能。',
  ],
  [
    'Pilih paket langganan atau tukar Leosiqra Coin (LSQ) supaya catatanmu tetap lengkap.',
    'Choose a plan or use Leosiqra Coin (LSQ) to keep your records complete.',
    '请选择套餐或使用 Leosiqra Coin（LSQ），让记录保持完整。',
  ],
  // Olahragaku & Sehatku
  ['🍽️ Jendela makanmu sudah buka', '🍽️ Your eating window is open', '🍽️ 你的进食时段已开始'],
  ['⏳ Jendela makan tutup 1 jam lagi', '⏳ Your eating window closes in 1 hour', '⏳ 进食时段将在 1 小时后结束'],
  [
    'Waktunya makan sampai {a}. Mulai dengan protein & sayur supaya kenyang lebih lama.',
    'You can eat until {a}. Start with protein & vegetables to stay full longer.',
    '可以进食到 {a}。先吃蛋白质和蔬菜，更耐饿。',
  ],
  [
    'Tutup jam {a}. Kalau masih lapar, makan sekarang — setelah itu cukup air putih.',
    "It closes at {a}. If you're still hungry, eat now. After that, just water.",
    '{a} 结束。如果还饿，现在就吃，之后只喝水。',
  ],
  [
    '🩺 Sudah hampir setahun sejak cek terakhirmu',
    "🩺 It's been almost a year since your last checkup",
    '🩺 距离上次检查已近一年',
  ],
  [
    '{n} cek kesehatan rutin jatuh tempo dalam seminggu ini. Ingat, ada Cek Kesehatan Gratis setahun sekali di puskesmas.',
    'Routine checkups due this week: {n}. Remember, community health centers (puskesmas) offer a free checkup once a year.',
    '本周有 {n} 项例行检查到期。提醒：社区卫生中心（puskesmas）每年提供一次免费体检。',
  ],
  ['📋 Klaim "{a}" belum ada kabar', '📋 No news yet on the claim "{a}"', '📋 理赔“{a}”尚无消息'],
  ['📋 {n} klaim asuransi belum ada kabar', '📋 No news yet on {n} insurance claims', '📋 {n} 笔保险理赔尚无消息'],
  [
    'Sudah 14 hari sejak diajukan. Coba hubungi call center asuransimu, lalu perbarui statusnya di Sehatku.',
    "It's been 14 days since you filed. Try calling your insurer, then update the status in My Health.",
    '提交已满 14 天。请联系保险公司客服，然后在“我的健康”中更新状态。',
  ],
  [
    '🛡️ {n} premi asuransi jatuh tempo {waktu}',
    '🛡️ {n} insurance premiums are due {waktu}',
    '🛡️ {n} 笔保费{waktu}到期',
  ],
  ['🛡️ Premi {a} — {waktu}', '🛡️ Premium: {a}, due {waktu}', '🛡️ 保费 {a}，{waktu}到期'],
  [
    'Bayar tepat waktu supaya perlindunganmu tetap aktif. Catat di Sehatku › Asuransi.',
    'Pay on time to keep your cover active. Record it in My Health › Insurance.',
    '按时缴费以保持保障有效。请在“我的健康 › 保险”中记录。',
  ],
  [
    '{a}. Bayar tepat waktu supaya perlindunganmu tetap aktif. Catat di Sehatku › Asuransi.',
    '{a}. Pay on time to keep your cover active. Record it in My Health › Insurance.',
    '{a}。按时缴费以保持保障有效。请在“我的健康 › 保险”中记录。',
  ],
  [
    '{a}. Bayar tepat waktu supaya perlindunganmu tetap aktif.',
    '{a}. Pay on time to keep your cover active.',
    '{a}。按时缴费以保持保障有效。',
  ],
  // Ringkasan & pengingat harian
  ['Ringkasan Kemarin', "Yesterday's Summary", '昨日汇总'],
  ['Pengeluaran {rp}, Pemasukan {rpb}', 'Expenses {rp}, Income {rpb}', '支出 {rp}，收入 {rpb}'],
  ['Pengeluaran {rp}', 'Expenses {rp}', '支出 {rp}'],
  ['Waktunya tutup hari', 'Time to close the day', '该收尾了'],
  [
    'Semenit bareng Leo: catat yang tadi, lalu istirahat.',
    "One minute with Leo: record today's spending, then rest.",
    '和 Leo 花一分钟：记下今天的账，然后休息。',
  ],
  ['{a} — ketuk untuk mencatat.', '{a}. Tap to record it.', '{a}。点按即可记录。'],
  ['Ketuk untuk melihat pengingatmu.', 'Tap to see your reminder.', '点按查看提醒。'],
  // Wawasan mingguan
  [
    '📊 Pengeluaran {kategori} naik {a}% minggu ini',
    '📊 {kategori} spending is up {a}% this week',
    '📊 本周{kategori}支出上升 {a}%',
  ],
  ['📊 Pengeluaran turun {a}% minggu ini', '📊 Spending is down {a}% this week', '📊 本周支出下降 {a}%'],
  [
    '📊 Kamu konsisten nabung {a} minggu berturut-turut, lanjutkan!',
    "📊 You've saved {a} weeks in a row, keep it up!",
    '📊 你已连续 {a} 周存钱，继续保持！',
  ],
  [
    '📊 Sudah {a} minggu berturut-turut nabung — jangan putus minggu ini',
    "📊 {a} weeks of saving in a row. Don't break it this week",
    '📊 已连续 {a} 周存钱，本周别中断',
  ],
  [
    '📊 Minggu ini keluar {a} dari {b} transaksi',
    '📊 You spent {a} this week (transactions: {b})',
    '📊 本周支出 {a}，共 {b} 笔',
  ],
  [
    '7 hari terakhir {a}, minggu sebelumnya {b}. Pertahankan!',
    'Last 7 days {a}, the week before {b}. Keep it up!',
    '最近 7 天 {a}，前一周 {b}。继续保持！',
  ],
  [
    '7 hari terakhir {a}, minggu sebelumnya {b}.',
    'Last 7 days {a}, the week before {b}.',
    '最近 7 天 {a}，前一周 {b}。',
  ],
  ['Setoran bersih minggu ini {a}.', 'Net savings this week: {a}.', '本周净存入 {a}。'],
  [
    'Belum ada setoran tabungan dalam 7 hari terakhir.',
    'No savings deposits in the last 7 days.',
    '最近 7 天还没有存钱。',
  ],
  ['Terbesar: {kategori} ({a}).', 'Largest: {kategori} ({a}).', '最大支出：{kategori}（{a}）。'],
  ['🗓️ Rekap {bulan}', '🗓️ {bulan} recap', '🗓️ {bulan}回顾'],
  // Anggaran, tagihan, hutang
  ['🚨 Anggaran {kategori} sudah habis', '🚨 The {kategori} budget is used up', '🚨 {kategori}预算已用完'],
  ['⚠️ Anggaran {kategori} sudah {a}%', '⚠️ The {kategori} budget is at {a}%', '⚠️ {kategori}预算已用 {a}%'],
  [
    'Terpakai {a} dari {b} ({c}%). · +{d} kategori lain',
    'Used {a} of {b} ({c}%). Other categories: +{d}',
    '已用 {a}，预算 {b}（{c}%）。另有 {d} 个类别',
  ],
  ['Terpakai {a} dari {b} ({c}%).', 'Used {a} of {b} ({c}%).', '已用 {a}，预算 {b}（{c}%）。'],
  [
    'Sisa {a} sampai {dm}. · +{d} kategori lain',
    '{a} left until {dm}. Other categories: +{d}',
    '到 {dm} 前剩余 {a}。另有 {d} 个类别',
  ],
  ['Sisa {a} sampai {dm}.', '{a} left until {dm}.', '到 {dm} 前剩余 {a}。'],
  ['📅 {a} — 3 hari lagi ({dm})', '📅 {a}, in 3 days ({dm})', '📅 {a}，3 天后（{dm}）'],
  [
    'Setoran tabungan ini tercatat otomatis dari {a}. Pastikan saldonya cukup.',
    'This savings deposit is recorded automatically from {a}. Make sure the balance is enough.',
    '这笔存款将自动从 {a} 记录。请确保余额充足。',
  ],
  [
    'Setoran tabungan ini tercatat otomatis. Pastikan saldonya cukup.',
    'This savings deposit is recorded automatically. Make sure the balance is enough.',
    '这笔存款将自动记录。请确保余额充足。',
  ],
  [
    'Tagihan ini tercatat otomatis dari {a}. Pastikan saldonya cukup.',
    'This bill is recorded automatically from {a}. Make sure the balance is enough.',
    '这笔账单将自动从 {a} 记录。请确保余额充足。',
  ],
  [
    'Tagihan ini tercatat otomatis. Pastikan saldonya cukup.',
    'This bill is recorded automatically. Make sure the balance is enough.',
    '这笔账单将自动记录。请确保余额充足。',
  ],
  ['💸 Piutang peminjam jatuh tempo {waktu}', '💸 Money you lent is due {waktu}', '💸 你借出的钱{waktu}到期'],
  ['💸 Piutang {a} jatuh tempo {waktu}', '💸 Money lent to {a} is due {waktu}', '💸 借给 {a} 的钱{waktu}到期'],
  ['⏰ Hutang ke pemberi pinjaman jatuh tempo {waktu}', '⏰ Your debt is due {waktu}', '⏰ 你的欠款{waktu}到期'],
  ['⏰ Hutang ke {a} jatuh tempo {waktu}', '⏰ Your debt to {a} is due {waktu}', '⏰ 欠 {a} 的钱{waktu}到期'],
  ['Sisa {a} — waktunya ditagih ({dm}).', '{a} left. Time to collect it ({dm}).', '剩余 {a}，该催收了（{dm}）。'],
  [
    'Sisa {a}, jatuh tempo {dm}. Siapkan pembayarannya, lalu catat di Hutang & Piutang.',
    '{a} left, due {dm}. Get the payment ready, then record it in Debts.',
    '剩余 {a}，{dm} 到期。请准备付款，然后在“债务”中记录。',
  ],
  ['Tagihan {a} jatuh tempo {waktu}', 'The {a} bill is due {waktu}', '{a} 账单{waktu}到期'],
  [
    'Tagihan {a} · minimum {b} · jatuh tempo {tgl}.',
    'Bill {a} · minimum {b} · due {tgl}.',
    '账单 {a} · 最低还款 {b} · {tgl}到期。',
  ],
  ['Pengingat SPT Tahunan', 'Annual Tax Return Reminder', '年度报税提醒'],
  [
    'SPT Tahunan Pajak Penghasilan jatuh tempo 31 Maret. Cek draft otomatis kamu sekarang di Pajak Center — masih ada waktu ~2 bulan buat siap-siap.',
    'The annual income tax return is due 31 March. Check your automatic draft in the Tax Center. You still have about 2 months to prepare.',
    '年度所得税申报截止日为 3月31日。请在“税务中心”查看自动生成的草稿，还有约 2 个月准备。',
  ],
  [
    'Tinggal 11 hari lagi menuju batas lapor SPT Tahunan (31 Maret). Cek & siapkan draft di Pajak Center sebelum kena telat lapor.',
    'Only 11 days until the annual tax return deadline (31 March). Check and prepare your draft in the Tax Center before it is late.',
    '距离年度报税截止日（3月31日）只剩 11 天。请尽快在“税务中心”检查并准备草稿。',
  ],
  // Transaksi berulang
  ['Setoran Tabungan Otomatis', 'Automatic Savings Deposit', '自动存款'],
  [
    '{a} ({kategori}) - {b} berhasil disetor otomatis ke tabungan.',
    '{a} ({kategori}) - {b} was deposited to savings automatically.',
    '{a}（{kategori}）- {b} 已自动存入储蓄。',
  ],
  ['Transaksi Berulang Tercatat', 'Recurring Transaction Recorded', '定期交易已记录'],
  [
    '{a} ({kategori}) - {b} sudah tercatat otomatis.',
    '{a} ({kategori}) - {b} was recorded automatically.',
    '{a}（{kategori}）- {b} 已自动记录。',
  ],
  ['Jadwal Berulang Terlewat', 'Recurring Schedule Missed', '错过的定期计划'],
  [
    '{a}: {b} jadwal yang sudah lewat tidak dicatat otomatis supaya saldo tidak dobel. Cek & catat manual kalau perlu. Jadwal berikutnya {c}.',
    "{a}: missed schedules ({b}) weren't recorded automatically, so the balance isn't counted twice. Check and record them yourself if needed. Next schedule: {c}.",
    '{a}：为避免余额重复计算，{b} 个已过期的计划没有自动记录。如有需要请手动补记。下次计划：{c}。',
  ],
  // Usahaku
  ['🧾 Waktunya bayar {a}', '🧾 Time to pay {a}', '🧾 该支付 {a} 了'],
  [
    '{rp} untuk {b}. Sudah dibayar? Catat di Usahaku › Biaya.',
    '{rp} for {b}. Already paid? Record it in My Business › Costs.',
    '{b}：{rp}。已付款？请在“我的生意 › 费用”中记录。',
  ],
  ['⚠️ {a} belum tercatat', "⚠️ {a} hasn't been recorded", '⚠️ {a} 尚未记录'],
  [
    'Kas yang dipilih sudah tidak ada. Cek di Usahaku › Biaya.',
    'The selected cash account no longer exists. Check My Business › Costs.',
    '所选现金账户已不存在。请查看“我的生意 › 费用”。',
  ],
  [
    'Saldo {a} cuma {rp}. Kas tunai tidak bisa minus — catat dari kas lain, atau catat dulu penjualan yang belum tercatat. Cek di Usahaku › Biaya.',
    "{a} only has {rp}. Cash can't go below zero. Record it from another cash account, or record missing sales first. Check My Business › Costs.",
    '{a} 余额只有 {rp}。现金不能为负，请从其他现金账户记录，或先补记未记录的销售。请查看“我的生意 › 费用”。',
  ],
  ['🧾 {a} dicatat otomatis', '🧾 {a} was recorded automatically', '🧾 {a} 已自动记录'],
  ['{rp} dari {b} · {c}.', '{rp} from {b} · {c}.', '{rp}，来自 {b} · {c}。'],
  ['🧾 Utang ke {a} jatuh tempo {waktu}', '🧾 Your debt to {a} is due {waktu}', '🧾 欠 {a} 的款项{waktu}到期'],
  [
    'Sisa {a}, jatuh tempo {dm}. Bayar & catat di Usahaku.',
    '{a} left, due {dm}. Pay it and record it in My Business.',
    '剩余 {a}，{dm} 到期。请付款并在“我的生意”中记录。',
  ],
  [
    '🤝 Tagihan hari ini: {a} peminjam · {b}',
    "🤝 Today's collections: {a} borrowers · {b}",
    '🤝 今日收款：{a} 位借款人 · {b}',
  ],
  [
    '🤝 Tidak ada jadwal tagih hari ini · {a} tunggakan',
    '🤝 No collections scheduled today · {a} overdue',
    '🤝 今天没有收款安排 · {a} 笔逾期',
  ],
  [
    '{n} orang nunggak ({b}). Buka Tagihan hari ini di {usaha}.',
    "{n} people are overdue ({b}). Open Today's collections in {usaha}.",
    '{n} 人逾期（{b}）。请在 {usaha} 中打开“今日收款”。',
  ],
  [
    'Semua lancar. Buka Tagihan hari ini di {usaha}.',
    "All on track. Open Today's collections in {usaha}.",
    '一切正常。请在 {usaha} 中打开“今日收款”。',
  ],
  [
    'Hari ini libur atau memang tidak ada jadwal. Tunggakan {a} masih bisa ditagih di {usaha}.',
    "It's a day off or nothing is scheduled. Overdue {a} can still be collected in {usaha}.",
    '今天休息或没有安排。逾期款 {a} 仍可在 {usaha} 中催收。',
  ],
  // Barangku, Koleksiku, Langgananku
  ['🛡️ Garansi {a} habis {waktu}', '🛡️ The warranty for {a} ends {waktu}', '🛡️ {a} 的保修{waktu}到期'],
  [
    'Berlaku sampai {dm}. Ada yang rusak atau perlu servis? Klaim sebelum lewat.',
    "Valid until {dm}. Something broken or in need of service? Claim before it's over.",
    '有效期至 {dm}。有损坏或需要维修？请在到期前申请。',
  ],
  ['📈 Harga koleksimu melonjak', '📈 Your collection prices jumped', '📈 你的收藏价格大涨'],
  ['📉 Harga koleksimu turun', '📉 Your collection prices dropped', '📉 你的收藏价格下跌'],
  ['📊 Harga koleksimu bergerak', '📊 Your collection prices moved', '📊 你的收藏价格有变动'],
  ['{a}, dan {n} lainnya.', '{a}, and {n} more.', '{a}，以及另外 {n} 件。'],
  ['⏳ Masa coba {a} habis lusa', '⏳ The {a} trial ends in 2 days', '⏳ {a} 的试用后天到期'],
  [
    'Setelah itu mulai ditagih {a}. Batalkan sekarang kalau tidak mau lanjut.',
    "After that you'll be charged {a}. Cancel now if you don't want to continue.",
    '之后将开始收费 {a}。不想继续请立即取消。',
  ],
  ['💳 {a} ditagih besok', '💳 {a} will be charged tomorrow', '💳 {a} 明天扣款'],
  [
    'Dari {a}. Masih dipakai? Kalau tidak, batalkan sebelum tanggal tagih.',
    'From {a}. Still using it? If not, cancel before the billing date.',
    '从 {a} 扣款。还在用吗？不用的话请在扣款日前取消。',
  ],
  [
    'Masih dipakai? Kalau tidak, batalkan sebelum tanggal tagih.',
    'Still using it? If not, cancel before the billing date.',
    '还在用吗？不用的话请在扣款日前取消。',
  ],
];

// Isi rekap bulanan: bagian "Terbesar" dan ajakan stiker boleh ada atau tidak.
const REKAP: Pola[] = [true, false].flatMap((stiker) =>
  [true, false].flatMap((besar) =>
    [true, false].map(
      (sisa): Pola => [
        `Masuk {a} · Keluar {b}${besar ? ' · Terbesar: {kategori} ({c})' : ''}${sisa ? '. Sisa {d} 👍' : '. Minus {d}.'}${stiker ? ' Ketuk untuk jadikan stiker.' : ''}`,
        `Income {a} · Expenses {b}${besar ? ' · Largest: {kategori} ({c})' : ''}${sisa ? '. {d} left 👍' : '. Short by {d}.'}${stiker ? ' Tap to turn it into a sticker.' : ''}`,
        `收入 {a} · 支出 {b}${besar ? ' · 最大：{kategori}（{c}）' : ''}${sisa ? '。剩余 {d} 👍' : '。超支 {d}。'}${stiker ? '点按制作贴纸。' : ''}`,
      ],
    ),
  ),
);

/** Terjemahan judul/isi notifikasi, atau null kalau tidak dikenal (mis. pengumuman admin). `i`: 0 = en, 1 = zh. */
export const cocokkanNotif = buatPencocok(() => [...REKAP, ...TETAP]);
