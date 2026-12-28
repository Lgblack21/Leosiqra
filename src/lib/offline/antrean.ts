import { cloudflareApi, GagalJaringan } from '../cloudflare-api';
import { idCatatan } from './tempelan';
import {
  daftarAntrean,
  hapusAntrean,
  modeAplikasi,
  simpanAntrean,
  uidSekarang,
  urutBaru,
  ME,
  type ItemAntrean,
  type JenisCatatan,
} from './simpanan';

export const ANTREAN_BERUBAH = 'leosiqra:antrean-berubah';
const kabari = (perluKirim: boolean) =>
  window.dispatchEvent(new CustomEvent<boolean>(ANTREAN_BERUBAH, { detail: perluKirim }));
const BATAS_KIRIM_MS = 12_000;

const kunci = async <T>(kerja: () => Promise<T>): Promise<T> =>
  navigator.locks ? ((await navigator.locks.request('leosiqra-antrean', kerja)) as T) : kerja();

export const hariIniWIB = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

const masukkan = async (item: Omit<ItemAntrean, 'uid' | 'urut' | 'dibuat' | 'coba'>) => {
  const uid = await uidSekarang();
  if (!uid) throw new GagalJaringan();
  try {
    await simpanAntrean({ ...item, uid, urut: urutBaru(), dibuat: new Date().toISOString(), coba: 0 });
  } catch {
    throw new Error(
      'Belum tersimpan: tidak ada internet dan penyimpanan HP tidak bisa dipakai. Coba lagi saat online.',
    );
  }
  void navigator.storage?.persist?.().catch(() => undefined);
  kabari(true);
};

export async function kirimCatatan<T extends object>(input: {
  jenis: JenisCatatan;
  path: string;
  json: Record<string, unknown>;
}): Promise<{ id: string; jawaban: T | null }> {
  const id = crypto.randomUUID();
  const json = { ...input.json, id };
  const bisaAntre = modeAplikasi();
  let pernahDikirim = false;
  if (!bisaAntre || navigator.onLine !== false) {
    try {
      const jawaban = await cloudflareApi<T>(input.path, {
        method: 'POST',
        json,
        ...(bisaAntre ? { batasMs: BATAS_KIRIM_MS } : {}),
      });
      return { id, jawaban };
    } catch (e) {
      if (!bisaAntre || !(e instanceof GagalJaringan)) throw e;
      pernahDikirim = true;
    }
  }
  const antre = { ...json, date: input.json.date || hariIniWIB() };
  await masukkan({
    id,
    txId: id,
    tipe: 'catatan',
    jenis: input.jenis,
    method: 'POST',
    path: input.path,
    json: antre,
    pernahDikirim,
  });
  return { id, jawaban: null };
}

export async function kirimSusulan(txId: string, path: string, method: 'POST' | 'PUT', json: Record<string, unknown>) {
  const antre = async () => {
    const semua = await daftarAntrean(await uidSekarang()).catch(() => [] as ItemAntrean[]);
    return semua.some((x) => x.tipe === 'catatan' && x.txId === txId);
  };
  if (!modeAplikasi() || !(await antre())) {
    try {
      await cloudflareApi(path, { method, json });
      return;
    } catch (e) {
      if (!modeAplikasi() || !(e instanceof GagalJaringan)) throw e;
    }
  }
  await masukkan({ id: crypto.randomUUID(), txId, tipe: 'susulan', method, path, json, pernahDikirim: true });
}

export const batalkanAntrean = (idBaris: string) => {
  if (!modeAplikasi()) return Promise.resolve(false);
  return kunci(async () => {
    const txId = idCatatan(idBaris);
    const semua = await daftarAntrean(await uidSekarang()).catch(() => [] as ItemAntrean[]);
    const catatan = semua.find((x) => x.tipe === 'catatan' && x.txId === txId);
    if (!catatan) return false;
    if (catatan.pernahDikirim) {
      await masukkan({
        id: `hapus-${txId}`,
        txId,
        tipe: 'hapus',
        method: 'DELETE',
        path: `/api/member/transactions/${txId}?reverse=1`,
        pernahDikirim: true,
      });
    }
    await hapusAntrean(semua.filter((x) => x.txId === txId && x.tipe !== 'hapus').map((x) => x.id));
    kabari(true);
    return true;
  });
};

export const cekMasihAntre = async (idBaris: string) => {
  if (!modeAplikasi()) return false;
  const semua = await daftarAntrean(await uidSekarang()).catch(() => [] as ItemAntrean[]);
  return semua.some((x) => x.tipe === 'catatan' && x.txId === idCatatan(idBaris));
};

const MAKS_COBA = 10;

export const kirimAntrean = (): Promise<number> =>
  kunci(async () => {
    if (navigator.onLine === false) return 0;
    const uid = await uidSekarang();
    let menunggu = (await daftarAntrean(uid).catch(() => [] as ItemAntrean[])).filter((x) => !x.gagal);
    if (!menunggu.length) return 0;
    const me = await cloudflareApi<{ user?: { id?: string } | null }>(ME, {
      cache: 'no-store',
      batasMs: BATAS_KIRIM_MS,
      tanpaSalinan: true,
    }).catch(() => null);
    if (!me?.user?.id || me.user.id !== uid) return 0;

    let terkirim = 0;
    const tahan = new Set<string>();
    while (menunggu.length) {
      const item = menunggu.shift()!;
      if (tahan.has(item.txId)) continue;
      try {
        if (!item.pernahDikirim) await simpanAntrean({ ...item, pernahDikirim: true });
        await cloudflareApi(item.path, {
          method: item.method,
          ...(item.json ? { json: item.json } : {}),
          batasMs: BATAS_KIRIM_MS,
        });
        await hapusAntrean([item.id]);
        terkirim++;
      } catch (e) {
        if (e instanceof GagalJaringan) break;
        const status = (e as { status?: number }).status ?? 0;
        if (status === 401 || status === 423) break;
        const nanti = status === 0 || status === 408 || status === 429 || status >= 500;
        if (item.tipe === 'hapus' && status === 404) {
          await hapusAntrean([item.id]);
        } else if (nanti && item.coba + 1 < MAKS_COBA) {
          tahan.add(item.txId);
          await simpanAntrean({ ...item, pernahDikirim: true, coba: item.coba + 1 });
        } else if (item.tipe === 'susulan') {
          console.warn('Pelengkap catatan tidak tersimpan:', e);
          await hapusAntrean([item.id]);
        } else {
          tahan.add(item.txId);
          await simpanAntrean({
            ...item,
            pernahDikirim: true,
            coba: 0,
            gagal: e instanceof Error ? e.message : 'Ditolak server.',
          });
        }
      }
      if (!menunggu.length) {
        menunggu = (await daftarAntrean(uid)).filter((x) => !x.gagal && !tahan.has(x.txId));
      }
    }
    kabari(false);
    return terkirim;
  });

export const antreanGagal = async () =>
  (await daftarAntrean(await uidSekarang()).catch(() => [] as ItemAntrean[])).filter((x) => x.gagal);
export const adaAntrean = async () =>
  (await daftarAntrean(await uidSekarang()).catch(() => [] as ItemAntrean[])).some((x) => !x.gagal);
export const cobaLagi = async (item: ItemAntrean) => {
  await simpanAntrean({ ...item, gagal: undefined, coba: 0 });
  kabari(true);
};
