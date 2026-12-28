import { useBahasa, type Bahasa } from '../bahasaDepan';

const T = {
  aiJudul: ['Izinkan AI membaca data ini?', 'Allow AI to read this data?', '允许 AI 读取这些数据吗？'],
  aiBuka: [
    'Fitur ini memakai AI dari pihak ketiga. Data yang kamu kirim ke fitur AI diteruskan ke OpenRouter (Amerika Serikat), lalu ke penyedia modelnya, saat ini terutama Google.',
    'This feature uses third-party AI. What you send to an AI feature is passed to OpenRouter (United States) and then to the model provider, currently mainly Google.',
    '此功能使用第三方 AI。您发送给 AI 功能的内容会转交给 OpenRouter（美国），再转交给模型提供商，目前主要是 Google。',
  ],
  aiYang: ['Yang dikirim', 'What is sent', '发送的内容'],
  ai1: [
    'Teks, foto, atau rekaman suara yang kamu pakai di fitur AI.',
    'The text, photo, or voice recording you use in an AI feature.',
    '您在 AI 功能中使用的文字、照片或录音。',
  ],
  ai2: [
    'Untuk Tanya Leo dan saran: ringkasan keuangan, dan catatan makan atau olahraga kalau berkaitan.',
    'For Ask Leo and suggestions: a summary of your finances, plus meal or exercise notes when relevant.',
    '用于“问 Leo”和建议：您的财务摘要，以及相关时的饮食或运动记录。',
  ],
  ai3: [
    'Email bank yang formatnya belum dikenal, dengan nomor rekening disamarkan.',
    'Bank emails in a format we do not recognise, with account numbers masked.',
    '格式无法识别的银行邮件，其中账号会被遮盖。',
  ],
  aiTidak: [
    'Tidak wajib. Tanpa izin ini kamu tetap bisa mencatat sendiri dan memakai fitur utama. Izin bisa dicabut kapan saja di Privasi & keamanan.',
    'This is optional. Without it you can still record things yourself and use the main features. You can withdraw it any time in Privacy & security.',
    '此项为可选。不授权也可以手动记账并使用主要功能。您可随时在“隐私与安全”中撤回。',
  ],
  aiYa: ['Izinkan AI', 'Allow AI', '允许 AI'],
  sehatJudul: ['Simpan data kesehatanmu?', 'Save your health data?', '保存您的健康数据吗？'],
  sehatBuka: [
    'Data kesehatan termasuk data pribadi yang dilindungi khusus, jadi kami minta izinmu secara terpisah.',
    'Health data is specially protected personal data, so we ask for your permission separately.',
    '健康数据属于受特别保护的个人数据，因此我们单独征求您的同意。',
  ],
  sehat1: [
    'Yang disimpan hanya yang kamu isi: berat dan ukuran badan, hasil cek, makanan, latihan, polis, dan klaim.',
    'We store only what you enter: weight and measurements, check results, meals, workouts, policies, and claims.',
    '我们只保存您填写的内容：体重和身体数据、检查结果、饮食、锻炼、保单和理赔。',
  ],
  sehat2: [
    'Dipakai untuk menampilkan catatan, menghitung perkiraan, dan mengingatkan jadwal. Tidak dijual dan tidak dipakai untuk iklan.',
    'It is used to show your records, calculate estimates, and send reminders. It is never sold or used for advertising.',
    '用于显示记录、计算估算值和发送提醒。绝不出售，也不用于广告。',
  ],
  sehat3: [
    'Kalau izinnya dicabut, semua data kesehatanmu di Leosiqra ikut dihapus.',
    'If you withdraw this permission, all your health data in Leosiqra is deleted.',
    '如果您撤回此许可，您在 Leosiqra 的所有健康数据将被删除。',
  ],
  sehatTidak: [
    'Ini bukan layanan medis. Hasilnya perkiraan dan tidak menggantikan dokter.',
    'This is not a medical service. Results are estimates and do not replace a doctor.',
    '这不是医疗服务。结果仅为估算，不能代替医生。',
  ],
  sehatYa: ['Izinkan & simpan', 'Allow & save', '允许并保存'],
  nanti: ['Tidak sekarang', 'Not now', '暂不'],
  baca: ['Baca Kebijakan Privasi', 'Read the Privacy Policy', '阅读隐私政策'],
  gagal: ['Belum tersimpan. Periksa koneksi, lalu coba lagi.', 'Not saved. Check your connection and try again.', '未保存。请检查网络后重试。'],

  pusat: ['Pusat Privasi & Keamanan', 'Privacy & Security Center', '隐私与安全中心'],
  pusatDesk: [
    'Semua izin dan data yang bisa kamu atur sendiri, di satu tempat.',
    'Every permission and piece of data you control, in one place.',
    '您可以自行管理的所有许可和数据，都在这里。',
  ],
  izin: ['Izin pemakaian data', 'Data permissions', '数据使用许可'],
  aiToggle: ['Pemrosesan AI', 'AI processing', 'AI 处理'],
  aiToggleDesk: [
    'Mengirim teks, foto, atau suara yang kamu pakai di fitur AI ke OpenRouter dan penyedia modelnya. Kalau dimatikan, fitur AI berhenti.',
    'Sends the text, photos, or voice you use in AI features to OpenRouter and its model providers. When off, AI features stop.',
    '将您在 AI 功能中使用的文字、照片或语音发送给 OpenRouter 及其模型提供商。关闭后 AI 功能停止。',
  ],
  sehatToggle: ['Data kesehatan', 'Health data', '健康数据'],
  sehatToggleDesk: [
    'Menyimpan catatan makan, olahraga, cek kesehatan, dan asuransi. Mematikan izin ini menghapus semua datanya.',
    'Stores meals, workouts, health checks, and insurance records. Turning this off deletes all of that data.',
    '保存饮食、运动、健康检查和保险记录。关闭会删除所有这些数据。',
  ],
  sejak: ['Diizinkan {t}', 'Allowed on {t}', '允许于 {t}'],
  belum: ['Belum diizinkan', 'Not allowed yet', '尚未允许'],
  cabutSehatJudul: ['Hapus semua data kesehatan?', 'Delete all health data?', '删除所有健康数据？'],
  cabutSehatIsi: [
    'Catatan makan beserta fotonya, berat badan, latihan, hasil cek, polis, dan klaim akan dihapus permanen. Transaksi biaya kesehatan di catatan keuangan tetap ada.',
    'Meals and their photos, weight, workouts, check results, policies, and claims are deleted permanently. Health expenses in your finance records stay.',
    '饮食记录及照片、体重、锻炼、检查结果、保单和理赔将被永久删除。财务记录中的医疗支出会保留。',
  ],
  cabutSehatYa: ['Cabut izin & hapus', 'Withdraw & delete', '撤回并删除'],
  sumber: ['Pembacaan otomatis', 'Automatic reading', '自动读取'],
  notif: ['Notification Reader', 'Notification Reader', 'Notification Reader'],
  notifAktif: ['Aktif · {n} aplikasi dipilih', 'On · {n} apps selected', '已开启 · 已选 {n} 个应用'],
  notifMati: ['Tidak aktif', 'Off', '未开启'],
  notifAndroid: [
    'Hanya di aplikasi Android. Tidak aktif di perangkat ini.',
    'Android app only. Not active on this device.',
    '仅限 Android 应用。此设备未启用。',
  ],
  notifDicabut: ['Izin Android dicabut', 'Android permission removed', 'Android 权限已撤回'],
  email: ['Pembaca email bank', 'Bank email reader', '银行邮件读取'],
  emailAktif: ['Aktif, lewat penerusan email', 'On, through email forwarding', '已开启，通过邮件转发'],
  emailMenunggu: ['Alamat dibuat, menunggu email pertama', 'Address created, waiting for the first email', '地址已创建，等待第一封邮件'],
  emailMati: ['Tidak aktif', 'Off', '未开启'],
  perangkat: ['Izin perangkat', 'Device permissions', '设备权限'],
  perangkatDesk: ['Kamera, mikrofon, dan notifikasi', 'Camera, microphone, and notifications', '相机、麦克风和通知'],
  data: ['Data kamu', 'Your data', '您的数据'],
  ekspor: ['Ekspor data', 'Export data', '导出数据'],
  eksporDesk: ['Unduh atau kirim catatanmu sebagai CSV', 'Download or email your records as CSV', '以 CSV 格式下载或发送记录'],
  riwayat: ['Hapus riwayat', 'Delete history', '删除历史'],
  riwayatDesk: [
    'Hanya jejaknya yang dihapus. Transaksi yang sudah kamu simpan tetap ada.',
    'Only the history is deleted. Transactions you already saved stay.',
    '仅删除历史记录。您已保存的交易会保留。',
  ],
  rNotif: ['Deteksi dari notifikasi', 'Detections from notifications', '通知检测记录'],
  rEmail: ['Deteksi dari email', 'Detections from email', '邮件检测记录'],
  rAi: ['Percakapan Tanya Leo', 'Ask Leo conversation', '“问 Leo”对话'],
  hapus: ['Hapus', 'Delete', '删除'],
  kosong: ['Kosong', 'Empty', '空'],
  hapusTanya: ['Hapus riwayat ini?', 'Delete this history?', '删除此历史记录？'],
  hapusIsi: [
    '{n} data akan dihapus permanen. Transaksi yang sudah disimpan tidak ikut terhapus.',
    '{n} entries will be deleted permanently. Saved transactions are not affected.',
    '{n} 条数据将被永久删除。已保存的交易不受影响。',
  ],
  terhapus: ['Riwayat dihapus.', 'History deleted.', '历史记录已删除。'],
  reset: ['Hapus semua catatan', 'Delete all records', '删除所有记录'],
  resetDesk: ['Akun, langganan, dan saldo LSQ tetap ada', 'Your account, plan, and LSQ balance stay', '账户、套餐和 LSQ 余额保留'],
  dokumen: ['Dokumen & bantuan', 'Documents & help', '文件与帮助'],
  dPrivasi: ['Kebijakan Privasi', 'Privacy Policy', '隐私政策'],
  dSyarat: ['Syarat & Ketentuan', 'Terms & Conditions', '条款与条件'],
  dCookie: ['Kebijakan Cookie', 'Cookie Policy', 'Cookie 政策'],
  dBayar: ['Kebijakan Pembayaran', 'Payment Policy', '付款政策'],
  dRefund: ['Kebijakan Refund', 'Refund Policy', '退款政策'],
  dLsq: ['Kebijakan LSQ', 'LSQ Policy', 'LSQ 政策'],
  dHapus: ['Cara menghapus akun', 'How to delete your account', '如何删除账户'],
  dKontak: ['Kontak & pengaduan', 'Contact & complaints', '联系与投诉'],
  baruJudul: ['Syarat dan Kebijakan Privasi diperbarui', 'Updated Terms and Privacy Policy', '条款和隐私政策已更新'],
  baruIsi: [
    'Sekarang ada penjelasan yang lebih lengkap soal AI, pembaca notifikasi dan email, LSQ, refund, dan hapus akun.',
    'They now explain AI, the notification and email readers, LSQ, refunds, and account deletion in more detail.',
    '现在更详细地说明了 AI、通知和邮件读取、LSQ、退款以及账户删除。',
  ],
  mengerti: ['Mengerti', 'Got it', '知道了'],

  nr1: [
    'Leosiqra dapat membaca notifikasi perangkat Android yang Anda izinkan untuk membantu mendeteksi informasi transaksi dan menyusun pencatatan keuangan.',
    'Leosiqra can read the Android device notifications you allow, to help detect transaction information and prepare your financial records.',
    'Leosiqra 可以读取您允许的 Android 设备通知，以帮助识别交易信息并整理财务记录。',
  ],
  nr2: [
    'Notifikasi dapat mengandung informasi pribadi seperti nama, nomor rekening, nominal, pesan, dan informasi lainnya.',
    'Notifications may contain personal information such as names, account numbers, amounts, messages, and other details.',
    '通知可能包含姓名、账号、金额、消息等个人信息。',
  ],
  nr3: [
    'Fitur ini bersifat opsional. Anda bebas tidak mengaktifkannya dan tetap dapat menggunakan fitur utama Leosiqra.',
    'This feature is optional. You are free to leave it off and can still use the main features of Leosiqra.',
    '此功能为可选。您可以不启用，仍可使用 Leosiqra 的主要功能。',
  ],
  nr4: [
    'Notifikasi dibaca di HP, juga saat Leosiqra ditutup. Hanya aplikasi yang kamu pilih yang isinya dibaca, dan notifikasi berisi OTP atau kode dilewati. Teks aslinya tidak dikirim. Yang masuk ke akunmu cuma nominal, jenis, nama toko atau penerima, nama aplikasi, dan waktunya. Daftar aplikasi di HP hanya ditampilkan supaya kamu bisa memilih.',
    'Notifications are read on your phone, even when Leosiqra is closed. Only the apps you choose are read, and notifications with an OTP or code are skipped. The original text is never sent. Only the amount, type, shop or recipient name, app name, and time reach your account. The list of apps on your phone is shown only so you can choose.',
    '通知在手机上读取，Leosiqra 关闭时也会读取。只读取您选择的应用，含 OTP 或验证码的通知会跳过。原文不会发送。进入您账户的只有金额、类型、商户或收款人名称、应用名称和时间。手机上的应用列表仅用于供您选择。',
  ],
  nrSms: [
    'SMS tidak dibaca. Aplikasi SMS, telepon, chat, email, dan pembuat kode diblokir, jadi tidak bisa dipilih.',
    'SMS is not read. SMS, phone, chat, email, and code generator apps are blocked, so they cannot be chosen.',
    '不读取短信。短信、电话、聊天、邮件和验证码生成类应用已被屏蔽，无法选择。',
  ],
  nrOtp: [
    'OTP tidak diambil. Notifikasi dari bank yang berisi OTP, PIN, atau kode dikenali di HP lalu langsung dibuang. Tidak disimpan dan tidak dikirim.',
    'OTPs are not taken. Bank notifications with an OTP, PIN, or code are recognised on your phone and discarded right away. They are not stored or sent.',
    '不获取 OTP。含 OTP、PIN 或验证码的银行通知会在手机上识别后立即丢弃，不保存也不发送。',
  ],
  nrAwas: [
    'Android memberi izin ini untuk semua notifikasi, dan Leosiqra yang menyaringnya. Penyaringnya ketat, tapi kode dengan kalimat yang tidak biasa bisa saja tidak dikenali. Kalau ragu, biarkan mati dan catat sendiri.',
    'Android grants this permission for all notifications, and Leosiqra does the filtering. The filter is strict, but a code in unusual wording might not be recognised. If in doubt, leave it off and record things yourself.',
    'Android 授予的是所有通知的权限，由 Leosiqra 进行过滤。过滤很严格，但措辞特殊的验证码可能无法识别。如有疑虑，请保持关闭并手动记账。',
  ],
  erOtp: [
    'Email berisi OTP, PIN, atau kode dikenali di server lalu langsung dibuang. Tidak disimpan, tidak ditampilkan, dan tidak dikirim ke AI.',
    'Emails with an OTP, PIN, or code are recognised on our server and discarded right away. They are not stored, shown, or sent to AI.',
    '含 OTP、PIN 或验证码的邮件会在服务器上识别后立即丢弃，不保存、不显示，也不发送给 AI。',
  ],
  erAwas: [
    'Teruskan hanya email transaksi dari bank, jangan semua email. Bank yang mengirim kode lewat alamat yang sama ikut diteruskan sebelum dibuang. Kalau tidak nyaman, biarkan mati dan catat sendiri.',
    'Forward only transaction emails from your bank, not all email. If a bank sends codes from the same address, those are forwarded too before being discarded. If you are not comfortable, leave it off and record things yourself.',
    '只转发银行的交易邮件，不要转发所有邮件。如果银行用同一地址发送验证码，这些邮件也会先被转发再丢弃。如不放心，请保持关闭并手动记账。',
  ],
  nrYa: ['Aktifkan Notification Reader', 'Turn on Notification Reader', '开启 Notification Reader'],
  nrTidak: ['Tidak Sekarang', 'Not Now', '暂不'],
  nrPelajari: ['Pelajari Privasi', 'Learn About Privacy', '了解隐私'],
  nrLewat: [
    'Oke, tidak diaktifkan. Semua fitur lain tetap bisa dipakai.',
    'Okay, it stays off. Every other feature still works.',
    '好的，保持关闭。其他功能照常使用。',
  ],
  nrUbah: ['Lihat lagi', 'Show again', '再次查看'],
  nrDicabut: [
    'Izin notifikasi di Android sudah dicabut, jadi pembacaan berhenti. Pilihan aplikasimu masih tersimpan di HP ini.',
    'The Android notification permission was removed, so reading has stopped. Your app choices are still saved on this phone.',
    'Android 通知权限已撤回，读取已停止。您选择的应用仍保存在此手机上。',
  ],
  nrHapusPilihan: ['Hapus pilihan & antrean', 'Delete choices & queue', '删除选择和队列'],

  er1: [
    'Leosiqra menyediakan fitur pembacaan email secara opsional untuk membantu mendeteksi informasi transaksi, tagihan, dan pemberitahuan keuangan. Fitur ini tidak wajib, dan Anda dapat mencabut akses kapan saja.',
    'Leosiqra offers optional email reading to help detect transactions, bills, and financial notices. It is not required, and you can withdraw access at any time.',
    'Leosiqra 提供可选的邮件读取功能，帮助识别交易、账单和财务通知。此功能非必需，您可随时撤回访问权限。',
  ],
  er2: [
    'Leosiqra tidak masuk ke Gmail-mu dan tidak punya kata sandi atau akses ke akunnya. Yang diterima hanya email yang kamu teruskan sendiri. Isi email tidak disimpan, cuma judul, pengirim, dan hasil bacanya. Email berisi OTP atau kode dibuang.',
    'Leosiqra does not sign in to your Gmail and has no password or access to it. It only receives the emails you forward. The email body is not stored, only the subject, sender, and the result. Emails with an OTP or code are discarded.',
    'Leosiqra 不会登录您的 Gmail，也没有其密码或访问权限。只会收到您自行转发的邮件。不保存邮件正文，只保存标题、发件人和读取结果。含 OTP 或验证码的邮件会被丢弃。',
  ],
  er3: [
    'Kalau formatnya belum dikenal, isinya dibaca AI dengan nomor rekening disamarkan, hanya kalau izin Pemrosesan AI menyala. Tanpa izin itu, usulannya datang kosong untuk kamu isi.',
    'If the format is not recognised, AI reads the text with account numbers masked, but only when AI processing is allowed. Otherwise the suggestion arrives blank for you to fill in.',
    '如果格式无法识别，AI 会在遮盖账号后读取内容，且仅在允许 AI 处理时进行。否则建议会以空白形式出现，由您填写。',
  ],
} as const satisfies Record<string, readonly [id: string, en: string, zh: string]>;

export type KunciPrivasi = keyof typeof T;
export const teksPrivasi = (b: Bahasa, k: KunciPrivasi, isi?: Record<string, string | number>): string =>
  T[k][b === 'en' ? 1 : b === 'zh' ? 2 : 0].replace(/\{(\w+)\}/g, (asli, x: string) => String(isi?.[x] ?? asli));
export const useTeksPrivasi = () => {
  const b = useBahasa();
  return (k: KunciPrivasi, isi?: Record<string, string | number>) => teksPrivasi(b, k, isi);
};
