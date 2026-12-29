export const PIN_ADMIN_EVENT = 'leosiqra:pin-admin';

let tiket: string | null = null;

export const pasangTiketPin = (isi: string | null) => {
  tiket = isi;
};
export const tiketPin = (path: string) => (path.startsWith('/api/admin/') ? tiket : null);
