export const EMAIL_RESMI = {
  support: 'support@leosiqra.com',
  billing: 'billing@leosiqra.com',
  info: 'info@leosiqra.com',
  bisnis: 'bisnis@leosiqra.com',
  admin: 'admin@leosiqra.com',
} as const;

export const EMAIL_KEPERLUAN = [
  { label: 'Pembayaran & langganan', email: EMAIL_RESMI.billing },
  { label: 'Pertanyaan umum', email: EMAIL_RESMI.info },
  { label: 'Kerja sama & iklan', email: EMAIL_RESMI.bisnis },
] as const;
