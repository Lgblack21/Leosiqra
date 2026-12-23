// Aplikasi terhubung (Gmail, Slack, …) butuh akun sungguhan: di demo daftarnya tampil, belum ada yang tersambung.
// Menekan "Hubungkan" ditolak lebih dulu oleh server/inti.ts dengan penjelasan.
export class Composio {
  sessions = { create: async () => ({ toolkits: async () => ({ items: [] }) }) };
}
