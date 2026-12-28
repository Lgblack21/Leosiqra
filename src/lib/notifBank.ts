import { useCallback, useEffect, useState } from 'react';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { auth } from '@/lib/cf-client';
import { aplikasiPribadi } from '@/lib/kodeRahasia';

export type StatusNotifBank = {
  tersedia: boolean;
  diizinkan: boolean;
  bolehMemberiTahu: boolean;
  pemilik: string;
  paket: string[];
};
export type AplikasiHp = { paket: string; nama: string; keuangan: boolean; terakhir: number };
type ItemAntrean = {
  id: string;
  aplikasi: string;
  jenis: 'pengeluaran' | 'pemasukan';
  nominal: number;
  catatan: string;
  mungkinTransfer: boolean;
  waktu: number;
};

interface NotifBankPlugin {
  status(): Promise<StatusNotifBank>;
  daftarAplikasi(): Promise<{ aplikasi: AplikasiHp[] }>;
  bukaIzin(): Promise<void>;
  bukaInfoAplikasi(): Promise<void>;
  atur(o: { pemilik: string; paket: string[] }): Promise<void>;
  matikan(): Promise<void>;
  antrean(): Promise<{ pemilik: string; isi: ItemAntrean[] }>;
  buang(o: { id: string[] }): Promise<void>;
  bersihkanNotif(): Promise<void>;
  addListener(nama: 'baru' | 'buka', fn: () => void): Promise<PluginListenerHandle>;
}
export const NotifBank = registerPlugin<NotifBankPlugin>('NotifBank');

export const INBOX_EVENT = 'leosiqra:inbox';

const adaPlugin = () => Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('NotifBank');

export async function statusNotifBank(): Promise<StatusNotifBank | null> {
  if (!adaPlugin()) return null;
  try {
    const s = await NotifBank.status();
    return s.tersedia ? s : null;
  } catch {
    return null;
  }
}

export const daftarAplikasiBoleh = () =>
  NotifBank.daftarAplikasi().then((r) => r.aplikasi.filter((a) => !aplikasiPribadi(a.paket, a.nama)));

let sudahDilepas = false;
async function lepasAplikasiPribadi(uid: string) {
  if (sudahDilepas) return;
  const { paket } = await NotifBank.status();
  if (paket.length) {
    const { aplikasi } = await NotifBank.daftarAplikasi();
    const nama = new Map(aplikasi.map((a) => [a.paket, a.nama]));
    const boleh = paket.filter((p) => !aplikasiPribadi(p, nama.get(p) ?? ''));
    if (boleh.length < paket.length) await NotifBank.atur({ pemilik: uid, paket: boleh });
  }
  sudahDilepas = true;
}

let berjalan: Promise<void> | null = null;
let ulangi = false;

export function sinkronNotifBank(): Promise<void> {
  if (berjalan) {
    ulangi = true;
    return berjalan;
  }
  berjalan = (async () => {
    do {
      ulangi = false;
      const uid = auth.currentUser?.uid;
      if (!uid || !adaPlugin()) return;
      const { pemilik, isi } = await NotifBank.antrean();
      if (!pemilik) return;
      if (pemilik !== uid) {
        await NotifBank.matikan();
        return;
      }
      await lepasAplikasiPribadi(uid);
      const kirim = isi.slice(0, 50);
      if (!kirim.length) return;
      await cloudflareApi('/api/member/inbox/notif', { method: 'POST', json: { items: kirim } });
      await NotifBank.buang({ id: kirim.map((i) => i.id) });
      window.dispatchEvent(new Event(INBOX_EVENT));
      if (isi.length > kirim.length) ulangi = true;
    } while (ulangi);
  })()
    .catch((e) => console.warn('Transaksi dari notifikasi belum terkirim:', e))
    .finally(() => {
      berjalan = null;
    });
  return berjalan;
}

let pasang: Promise<void> | null = null;
let bukaInbox: () => void = () => undefined;

export function mulaiNotifBank(buka: () => void) {
  bukaInbox = buka;
  if (!adaPlugin()) return;
  pasang ??= (async () => {
    await NotifBank.addListener('baru', () => void sinkronNotifBank());
    await NotifBank.addListener('buka', () => {
      void sinkronNotifBank();
      bukaInbox();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void sinkronNotifBank();
    });
    subscribeToCollectionChanges('accounts', () => void sinkronNotifBank());
  })().catch((e) => {
    pasang = null;
    console.warn('Pembaca notifikasi tidak aktif:', e);
  });
  void sinkronNotifBank();
}

export function useNotifBank() {
  const [status, setStatus] = useState<StatusNotifBank | null>(null);
  const muat = useCallback(() => statusNotifBank().then(setStatus), []);
  useEffect(() => {
    void muat();
    const lihat = () => {
      if (document.visibilityState === 'visible') void muat();
    };
    document.addEventListener('visibilitychange', lihat);
    return () => document.removeEventListener('visibilitychange', lihat);
  }, [muat]);
  const milikku = Boolean(status?.pemilik) && status?.pemilik === auth.currentUser?.uid;
  const paket = milikku ? (status?.paket ?? []) : [];
  return { status, paket, aktif: Boolean(status?.diizinkan) && paket.length > 0, muat };
}

const NAMA_LAIN: [RegExp, string][] = [
  [/brimo/i, 'BRI'],
  [/mybca/i, 'BCA'],
  [/livin/i, 'Mandiri'],
  [/wondr/i, 'BNI'],
  [/octo/i, 'CIMB'],
  [/byond/i, 'BSI'],
  [/^gojek$/i, 'GoPay'],
  [/^shopee$/i, 'ShopeePay'],
];
export const namaUntukRekening = (aplikasi: string) =>
  [aplikasi, ...NAMA_LAIN.filter(([re]) => re.test(aplikasi)).map(([, n]) => n)].join(' ');
