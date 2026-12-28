// Template email Leosiqra: satu kerangka (banner berlogo, kartu putih, kaki email) + isi per jenis.
// Dipakai Worker (kode verifikasi, reset sandi, izin HP baru, laporan bulanan) dan scripts/email/ekspor.mjs
// (ajakan berlangganan & support, untuk ditempel di Resend).
//
// Aturan email: hanya tabel + gaya inline, karena banyak aplikasi email membuang CSS lain. <style> cuma
// tambahan untuk mode gelap dan layar kecil. Gambar banner dibuat scripts/email/buat-banner.mjs; kalau
// gambarnya berubah, ganti nama filenya (aplikasi email menyimpan gambar per URL).
// Semua teks dari pengguna WAJIB lewat aman() sebelum masuk html.

export type BahasaEmail = 'id' | 'en' | 'zh';
export type Email = { subject: string; html: string; text: string };
export type BannerEmail = 'kode' | 'umum' | 'langganan' | 'support';

const SITUS = 'https://www.leosiqra.com';
const HURUF = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'PingFang SC','Microsoft YaHei',Arial,sans-serif";
const BIRU = '#0865e9';

const pilih = (b: BahasaEmail, id: string, en: string, zh: string) => (b === 'en' ? en : b === 'zh' ? zh : id);

export const aman = (v: string) =>
  v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const sapa = (b: BahasaEmail, nama: string) => pilih(b, `Halo ${nama},`, `Hi ${nama},`, `您好，${nama}：`);

// ── Potongan isi ────────────────────────────────────────────────────────────
export const judulEmail = (teks: string) =>
  `<h1 class="t1" style="margin:0 0 14px;font-size:24px;line-height:1.3;font-weight:800;letter-spacing:-0.3px;color:#071b59">${teks}</h1>`;
export const subjudul = (teks: string) =>
  `<h2 class="t1" style="margin:26px 0 6px;font-size:16px;line-height:1.4;font-weight:700;color:#071b59">${teks}</h2>`;
export const paragraf = (html: string) =>
  `<p class="t2" style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#334766">${html}</p>`;
export const catatanKecil = (html: string) =>
  `<p class="t3" style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#5f6f8a">${html}</p>`;
export const kotakInfo = (html: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td class="kotak t2" style="padding:16px 18px;background:#eff4fc;border-radius:14px;font-size:14px;line-height:1.6;color:#334766">${html}</td></tr></table>`;
export const tombol = (teks: string, url: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td bgcolor="${BIRU}" style="border-radius:12px;background:${BIRU}"><a href="${url}" style="display:inline-block;padding:15px 28px;font-size:15px;font-weight:700;line-height:1.2;color:#ffffff;text-decoration:none">${teks}</a></td></tr></table>`;

const KAKI = {
  bantuan: ['Butuh bantuan?', 'Need help?', '需要帮助？'],
  hubungi: ['Hubungi kami', 'Contact us', '联系我们'],
  privasi: ['Privasi', 'Privacy', '隐私'],
  bukanBank: [
    'Leosiqra adalah aplikasi pencatat keuangan, bukan bank dan bukan layanan pembayaran.',
    'Leosiqra is a personal finance tracker. It is not a bank or a payment service.',
    'Leosiqra 是个人记账应用，不是银行，也不是支付服务。',
  ],
} as const;

/** Bungkus isi dengan banner, kartu, dan kaki email. `intip` = kalimat yang tampil di sebelah judul di inbox. */
export const kerangkaEmail = (o: { bahasa: BahasaEmail; judul: string; intip: string; banner: BannerEmail; isi: string; kaki?: string; situs?: string }) => {
  const k = (x: readonly [string, string, string]) => pilih(o.bahasa, x[0], x[1], x[2]);
  const situs = o.situs ?? SITUS;
  return `<!doctype html>
<html lang="${o.bahasa === 'zh' ? 'zh-Hans' : o.bahasa}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${o.judul}</title>
<style>
:root{color-scheme:light dark}
@media (max-width:520px){.luar{padding:12px 8px 28px!important}.isi{padding:26px 20px 24px!important}.kode{font-size:34px!important;letter-spacing:7px!important}}
@media (prefers-color-scheme:dark){.latar{background:#060d24!important}.kartu{background:#0f1a3a!important;border-color:#22315f!important}.kotak{background:#18264f!important;border-color:#2b3d73!important}.t1{color:#ffffff!important}.t2{color:#ccd7ee!important}.t3{color:#9fb0d3!important}.garis{border-color:#22315f!important}.kode{color:#ffffff!important}.tautan{color:#7db8ff!important}.naik{color:#4ade9f!important}.turun{color:#ff8fa3!important}}
</style>
</head>
<body class="latar" style="margin:0;padding:0;background:#e9f0fb">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px">${o.intip}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>
<table role="presentation" class="latar" width="100%" cellpadding="0" cellspacing="0" style="background:#e9f0fb"><tr><td class="luar" align="center" style="padding:32px 12px 40px;font-family:${HURUF}">
<table role="presentation" class="kartu" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #d9e4f5;border-radius:22px;border-collapse:separate;overflow:hidden">
<tr><td bgcolor="#071b59" style="padding:0;background:#071b59;border-radius:21px 21px 0 0;font-size:0;line-height:0"><a href="${situs}" style="text-decoration:none"><img src="${situs}/images/email/banner-${o.banner}-1.jpg" width="600" alt="Leosiqra" style="display:block;width:100%;height:auto;border:0;border-radius:21px 21px 0 0;color:#ffffff;font-family:${HURUF};font-size:28px;line-height:90px;font-weight:800;text-align:center"></a></td></tr>
<tr><td class="isi" align="left" style="padding:34px 38px 30px;text-align:left">
${o.isi}
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px"><tr><td class="t3" align="center" style="padding:22px 20px 0;font-size:12px;line-height:1.7;color:#5f6f8a">
${k(KAKI.bantuan)} <a class="tautan" href="${situs}/hubungi-kami" style="color:${BIRU};text-decoration:none;font-weight:600">${k(KAKI.hubungi)}</a> &nbsp;·&nbsp; <a class="tautan" href="${situs}" style="color:${BIRU};text-decoration:none;font-weight:600">leosiqra.com</a> &nbsp;·&nbsp; <a class="tautan" href="${situs}/privacy" style="color:${BIRU};text-decoration:none;font-weight:600">${k(KAKI.privasi)}</a><br>
${k(KAKI.bukanBank)}${o.kaki ? `<br>${o.kaki}` : ''}
</td></tr></table>
</td></tr></table>
</body>
</html>`;
};

// ── 1. Kode verifikasi (OTP) ─────────────────────────────────────────────────────
export const emailKodeMasuk = (o: { bahasa: BahasaEmail; nama: string; kode: string; perangkat: string; menit: number; situs?: string }): Email => {
  const { bahasa: b, nama, kode, perangkat, menit } = o;
  const judul = pilih(b, 'Kode verifikasi Leosiqra', 'Your Leosiqra verification code', 'Leosiqra 验证码');
  const berlaku = pilih(b, `Berlaku ${menit} menit, sekali pakai`, `Valid for ${menit} minutes, one use only`, `${menit} 分钟内有效，仅限一次`);
  const isi =
    judulEmail(pilih(b, 'Ini kode verifikasimu', 'Here is your verification code', '您的验证码')) +
    paragraf(aman(sapa(b, nama))) +
    paragraf(
      pilih(
        b,
        `Ada yang mencoba masuk ke akunmu dari <b>${aman(perangkat)}</b>. Kalau itu kamu, masukkan kode ini:`,
        `Someone is trying to log in to your account from <b>${aman(perangkat)}</b>. If that's you, enter this code:`,
        `有人正在通过 <b>${aman(perangkat)}</b> 登录您的账户。如果是您本人，请输入此验证码：`,
      ),
    ) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td class="kotak" align="center" style="padding:24px 10px 20px;background:#eff4fc;border:1px solid #cfdff8;border-radius:18px">
<div class="kode" style="font-size:42px;line-height:1.15;font-weight:800;letter-spacing:11px;padding-left:11px;color:#071b59;font-variant-numeric:tabular-nums;white-space:nowrap">${aman(kode)}</div>
<div class="t3" style="padding-top:10px;font-size:13px;line-height:1.5;color:#5f6f8a">${berlaku}</div>
</td></tr></table>` +
    catatanKecil(
      pilih(
        b,
        '<b>Jangan berikan kode ini ke siapa pun,</b> termasuk yang mengaku dari Leosiqra. Kami tidak pernah memintanya.',
        '<b>Never share this code with anyone,</b> including people claiming to be from Leosiqra. We never ask for it.',
        '<b>请勿将此验证码告诉任何人，</b>包括自称 Leosiqra 工作人员的人。我们绝不会向您索取。',
      ),
    ) +
    catatanKecil(
      pilih(
        b,
        `Bukan kamu yang mencoba masuk? Abaikan email ini dan segera <a class="tautan" href="${o.situs ?? SITUS}/auth/forgot-password" style="color:${BIRU}">ganti kata sandi</a>.`,
        `Not you? Ignore this email and <a class="tautan" href="${o.situs ?? SITUS}/auth/forgot-password" style="color:${BIRU}">change your password</a> right away.`,
        `不是您本人操作？请忽略此邮件并立即<a class="tautan" href="${o.situs ?? SITUS}/auth/forgot-password" style="color:${BIRU}">更改密码</a>。`,
      ),
    );
  return {
    subject: `${judul}: ${kode}`,
    html: kerangkaEmail({ bahasa: b, judul, intip: berlaku, banner: 'kode', isi, situs: o.situs }),
    text: pilih(
      b,
      `Halo ${nama},\n\nKode verifikasi Leosiqra kamu: ${kode}\nBerlaku ${menit} menit. Percobaan masuk dari: ${perangkat}.\n\nJangan berikan kode ini ke siapa pun. Bukan kamu? Abaikan email ini dan segera ganti kata sandi.`,
      `Hi ${nama},\n\nYour Leosiqra verification code: ${kode}\nValid for ${menit} minutes. Login attempt from: ${perangkat}.\n\nNever share this code with anyone. Not you? Ignore this email and change your password right away.`,
      `您好，${nama}：\n\n您的 Leosiqra 验证码：${kode}\n${menit} 分钟内有效。登录设备：${perangkat}。\n\n请勿将此验证码告诉任何人。不是您本人操作？请忽略此邮件并立即更改密码。`,
    ),
  };
};

// ── 2. Ajakan berlangganan ──────────────────────────────────────────────────
export type PaketEmail = { nama: string; harga: string; scan: number; chat: number; unggulan?: boolean };
/** `nama` & `berhentiUrl` boleh berupa penanda Resend, jadi tidak di-escape di sini. */
export const emailLangganan = (o: { bahasa: BahasaEmail; nama: string; paket: PaketEmail[]; berhentiUrl: string; situs?: string }): Email => {
  const { bahasa: b, nama, paket } = o;
  const situs = o.situs ?? SITUS;
  const t = (id: string, en: string, zh: string) => pilih(b, id, en, zh);
  const subject = t('Biar AI yang bantu catat uangmu', 'Let AI help you track your money', '让 AI 帮您记账');
  const intip = t(`Paket Leosiqra mulai ${paket[0].harga} per bulan.`, `Leosiqra plans start at ${paket[0].harga} a month.`, `Leosiqra 套餐每月 ${paket[0].harga} 起。`);
  const tagline: Record<string, string> = {
    Basic: t('Catat uang tiap hari, AI secukupnya', 'Daily tracking with a bit of AI', '日常记账，适量使用 AI'),
    PRO: t('Buat yang serius, termasuk jualan', 'For serious tracking and small shops', '适合认真记账和做小生意的人'),
    MAX: t('Buat keluarga besar dan tim usaha', 'For big families and business teams', '适合大家庭和经营团队'),
  };
  const batas = (p: PaketEmail) =>
    t(`${p.scan} scan struk dan ${p.chat} chat AI per hari`, `${p.scan} receipt scans and ${p.chat} AI chats a day`, `每天 ${p.scan} 次小票扫描、${p.chat} 次 AI 对话`);
  const bulan = t('/bulan', '/month', '/月');
  const kartu = paket
    .map(
      (p) =>
        `<tr><td style="padding:0 0 12px"><table role="presentation" class="kotak" width="100%" cellpadding="0" cellspacing="0" style="background:${p.unggulan ? '#eff4fc' : '#ffffff'};border:${p.unggulan ? `2px solid ${BIRU}` : '1px solid #d9e4f5'};border-radius:16px;border-collapse:separate"><tr><td valign="middle" style="padding:16px 8px 16px 18px">
<div class="t1" style="font-size:17px;line-height:1.3;font-weight:800;color:#071b59">${p.nama}</div>
<div class="t2" style="padding-top:3px;font-size:13px;line-height:1.5;color:#334766">${tagline[p.nama] ?? ''}</div>
<div class="t3" style="padding-top:3px;font-size:13px;line-height:1.5;color:#5f6f8a">${batas(p)}</div>
</td><td class="t1" align="right" valign="middle" style="padding:16px 18px 16px 4px;white-space:nowrap;font-size:18px;font-weight:800;color:#071b59">${p.harga}<br><span class="t3" style="font-size:12px;font-weight:400;color:#5f6f8a">${bulan}</span></td></tr></table></td></tr>`,
    )
    .join('');
  const isi =
    judulEmail(t('Foto struknya, biar Leo yang mencatat', 'Snap the receipt, let Leo write it down', '拍下小票，让 Leo 帮您记')) +
    paragraf(sapa(b, nama)) +
    paragraf(
      t(
        'Mencatat itu gampang di hari pertama. Yang susah hari kesepuluh, waktu struk sudah menumpuk di dompet. Paket berbayar Leosiqra memberi jatah AI lebih banyak, jadi kamu tinggal foto atau ketik satu kalimat.',
        'Tracking is easy on day one. Day ten is the hard part, when the receipts have piled up in your wallet. A paid Leosiqra plan gives you more AI use, so a photo or one sentence is enough.',
        '第一天记账很容易，难的是第十天，小票已经在钱包里堆成一叠。付费套餐提供更多 AI 次数，拍张照或打一句话就行。',
      ),
    ) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 6px">${kartu}</table>` +
    catatanKecil(
      t(
        'Setiap langganan yang dibayar dengan uang dapat bonus Leosiqra Coin (LSQ) senilai 10% dari harga paket. LSQ hanya bisa dipakai di dalam Leosiqra dan tidak bisa diuangkan.',
        'Every subscription paid with money earns a bonus of Leosiqra Coin (LSQ) worth 10% of the plan price. LSQ can only be used inside Leosiqra and cannot be cashed out.',
        '用钱付款（非 LSQ 兑换）的订阅可获得套餐价格 10% 的 Leosiqra Coin (LSQ) 奖励。LSQ 只能在 Leosiqra 内使用，不能兑换现金。',
      ),
    ) +
    tombol(t('Pilih paket', 'Choose a plan', '选择套餐'), `${situs}/pembayaran`) +
    catatanKecil(
      t(
        'Bayarnya lewat transfer atau QRIS, lalu unggah bukti. Kami cek paling lama 1×24 jam. Tidak ada perpanjangan otomatis.',
        'Pay by bank transfer or QRIS, then upload the proof. We check it within 24 hours. Plans do not renew automatically.',
        '通过银行转账或 QRIS 付款，然后上传凭证。我们会在 24 小时内核实。套餐不会自动续费。',
      ),
    );
  const berhenti = t('Tidak mau menerima email seperti ini lagi?', "Don't want emails like this?", '不想再收到此类邮件？');
  const berhentiKata = t('Berhenti berlangganan email', 'Unsubscribe', '退订');
  return {
    subject,
    html: kerangkaEmail({
      bahasa: b,
      judul: subject,
      intip,
      banner: 'langganan',
      isi,
      situs: o.situs,
      kaki: `${berhenti} <a class="t3" href="${o.berhentiUrl}" style="color:#5f6f8a;text-decoration:underline">${berhentiKata}</a>`,
    }),
    text: `${sapa(b, nama)}\n\n${intip}\n\n${paket.map((p) => `${p.nama}: ${p.harga}${bulan}. ${batas(p)}.`).join('\n')}\n\n${t('Pilih paket', 'Choose a plan', '选择套餐')}: ${situs}/pembayaran\n\n${berhentiKata}: ${o.berhentiUrl}`,
  };
};

// ── 3. Support (balasan bantuan) ────────────────────────────────────────────
/** `nama`, `pesan`, dan `balasan` harus sudah aman untuk HTML (penanda Resend atau hasil aman()). */
export const emailSupport = (o: { bahasa: BahasaEmail; nama: string; pesan: string; balasan: string; situs?: string }): Email => {
  const { bahasa: b, nama, pesan, balasan } = o;
  const situs = o.situs ?? SITUS;
  const t = (id: string, en: string, zh: string) => pilih(b, id, en, zh);
  const subject = t('Balasan dari tim Leosiqra', 'A reply from the Leosiqra team', 'Leosiqra 团队的回复');
  const intip = t('Pesanmu sudah kami baca, ini jawabannya.', 'We read your message. Here is our answer.', '我们已阅读您的留言，以下是回复。');
  const pesanmu = t('Pesanmu', 'Your message', '您的留言');
  const isi =
    judulEmail(t('Ini jawaban untuk pesanmu', 'Here is our answer', '这是给您的回复')) +
    paragraf(sapa(b, nama)) +
    paragraf(t('Terima kasih sudah menghubungi kami.', 'Thank you for getting in touch.', '感谢您联系我们。')) +
    paragraf(`<span style="white-space:pre-line">${balasan}</span>`) +
    kotakInfo(`<b class="t1" style="color:#071b59">${pesanmu}</b><br><span style="white-space:pre-line">${pesan}</span>`) +
    paragraf(
      t(
        'Belum beres? Kabari kami lagi, sertakan tangkapan layar kalau ada.',
        'Still not solved? Write to us again, with a screenshot if you have one.',
        '还没解决？请再联系我们，如有截图请一并附上。',
      ),
    ) +
    tombol(t('Hubungi kami lagi', 'Contact us again', '再次联系我们'), `${situs}/hubungi-kami`) +
    catatanKecil(
      t(
        'Tim Leosiqra tidak pernah meminta kata sandi atau kode verifikasi, lewat email maupun WhatsApp.',
        'The Leosiqra team never asks for your password or verification code, by email or WhatsApp.',
        'Leosiqra 团队绝不会通过邮件或 WhatsApp 索取您的密码或验证码。',
      ),
    );
  return {
    subject,
    html: kerangkaEmail({ bahasa: b, judul: subject, intip, banner: 'support', isi, situs: o.situs }),
    text: `${sapa(b, nama)}\n\n${balasan}\n\n${pesanmu}:\n${pesan}\n\n${t('Hubungi kami lagi', 'Contact us again', '再次联系我们')}: ${situs}/hubungi-kami`,
  };
};

// ── 4. Konfirmasi akun sudah dihapus ─────────────────────────────────────────
export const emailAkunDihapus = (o: { bahasa: BahasaEmail; nama: string; acuan: string; situs?: string }): Email => {
  const { bahasa: b, nama, acuan } = o;
  const situs = o.situs ?? SITUS;
  const t = (id: string, en: string, zh: string) => pilih(b, id, en, zh);
  const subject = t('Akun Leosiqra kamu sudah dihapus', 'Your Leosiqra account has been deleted', '您的 Leosiqra 账户已删除');
  const intip = t(`Nomor acuan ${acuan}`, `Reference number ${acuan}`, `参考编号 ${acuan}`);
  const isiUtama = t(
    'Akun kamu beserta catatan keuangan, foto, dan data kesehatan di dalamnya sudah dihapus dari sistem kami. Penghapusan ini tidak bisa dibatalkan.',
    'Your account and the financial records, photos, and health data in it have been deleted from our systems. This cannot be undone.',
    '您的账户以及其中的财务记录、照片和健康数据已从我们的系统中删除。此操作无法撤销。',
  );
  const sisa = t(
    'Yang kami simpan hanya catatan pembayaran yang pernah disetujui (tanggal, nominal, paket) untuk pembukuan, tanpa nama dan email kamu. Cadangan otomatis di penyedia server terhapus sendiri mengikuti jadwal mereka.',
    'We keep only the record of approved payments (date, amount, plan) for bookkeeping, without your name or email. Automatic backups at our hosting provider expire on their own schedule.',
    '我们仅为记账保留已批准的付款记录（日期、金额、套餐），不含您的姓名和邮箱。服务器提供商的自动备份会按其周期自行清除。',
  );
  const bukan = t(
    'Bukan kamu yang menghapusnya? Segera hubungi support@leosiqra.com dan sebutkan nomor acuan di atas.',
    'Was this not you? Write to support@leosiqra.com right away and mention the reference number above.',
    '不是您本人操作？请立即联系 support@leosiqra.com 并注明上述参考编号。',
  );
  const label = t('Nomor acuan', 'Reference number', '参考编号');
  const isi =
    judulEmail(subject) +
    paragraf(aman(sapa(b, nama))) +
    paragraf(isiUtama) +
    kotakInfo(`${label}: <b>${aman(acuan)}</b>`) +
    paragraf(sisa) +
    catatanKecil(bukan);
  return {
    subject,
    html: kerangkaEmail({ bahasa: b, judul: subject, intip, banner: 'umum', isi, situs }),
    text: `${sapa(b, nama)}\n\n${isiUtama}\n\n${label}: ${acuan}\n\n${sisa}\n\n${bukan}`,
  };
};
