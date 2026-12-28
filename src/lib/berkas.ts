import { Capacitor, registerPlugin } from '@capacitor/core';
import { Haptics } from '@capacitor/haptics';

type BerkasPlugin = {
  simpan(o: { nama: string; mime: string; data: string; pesan?: string }): Promise<{ cara: 'simpan' | 'bagikan' }>;
  bagikan(o: { nama?: string; mime?: string; data?: string; judul?: string; teks?: string }): Promise<void>;
  cetak(o: { html?: string; judul?: string }): Promise<void>;
};

const Berkas = registerPlugin<BerkasPlugin>('Berkas');
const adaBerkas = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Berkas');

const EKSPOR = /^\/api\/[^?]*export[^?]*\.(csv|json|xlsx)$/;

let pesanSimpan = 'Tersimpan di HP';
let pesanGagal = 'Berkas gagal disimpan. Coba lagi.';
export function setPesanBerkas(simpan: string, gagal: string) {
  pesanSimpan = simpan;
  pesanGagal = gagal;
}

function keBase64(isi: Blob): Promise<string> {
  return new Promise((ok, gagal) => {
    const pembaca = new FileReader();
    pembaca.onload = () => ok(String(pembaca.result).split(',')[1] ?? '');
    pembaca.onerror = () => gagal(pembaca.error);
    pembaca.readAsDataURL(isi);
  });
}

const mimeBersih = (mime: string) => mime.split(';')[0].trim() || 'application/octet-stream';

function namaDariJawaban(jawaban: Response): string | undefined {
  const tajuk = jawaban.headers.get('content-disposition') ?? '';
  return /filename="?([^";]+)"?/i.exec(tajuk)?.[1];
}

async function simpanAlamat(alamat: string, nama: string) {
  try {
    const jawaban = await fetch(alamat);
    if (!jawaban.ok) throw new Error(String(jawaban.status));
    const isi = await jawaban.blob();
    await Berkas.simpan({
      nama: nama || namaDariJawaban(jawaban) || new URL(alamat, window.location.href).pathname.split('/').pop() || 'leosiqra',
      mime: mimeBersih(isi.type),
      data: await keBase64(isi),
      pesan: pesanSimpan,
    });
  } catch {
    window.alert(pesanGagal);
  }
}

function unduhan(a: HTMLAnchorElement): boolean {
  if (!a.href) return false;
  if (a.hasAttribute('download')) return true;
  const alamat = new URL(a.href, window.location.href);
  return alamat.origin === window.location.origin && EKSPOR.test(alamat.pathname);
}

function pasangUnduhan() {
  const klikAsli = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
    if (unduhan(this)) void simpanAlamat(this.href, this.download);
    else klikAsli.call(this);
  };
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || e.defaultPrevented || !unduhan(a)) return;
    e.preventDefault();
    void simpanAlamat(a.href, a.download);
  });
}

function pasangBagikan() {
  if (typeof navigator.share === 'function') return;
  const bisa = (d?: ShareData) => Boolean(d && (d.files?.length ? d.files.length === 1 : d.text || d.url || d.title));
  const bagikan = async (d?: ShareData) => {
    if (!bisa(d)) throw new TypeError('Tidak ada yang dibagikan');
    const teks = [d?.text, d?.url].filter(Boolean).join('\n');
    const berkas = d?.files?.[0];
    await Berkas.bagikan({
      judul: d?.title,
      teks: teks || (berkas ? undefined : d?.title),
      ...(berkas ? { nama: berkas.name, mime: mimeBersih(berkas.type), data: await keBase64(berkas) } : {}),
    });
  };
  Object.defineProperty(navigator, 'share', { value: bagikan, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: bisa, configurable: true });
}

function pasangGetar() {
  if (typeof navigator.vibrate === 'function') return;
  Object.defineProperty(navigator, 'vibrate', {
    configurable: true,
    value: (pola: number | number[]) => {
      const lama = Array.isArray(pola) ? Math.max(0, ...pola) : pola;
      if (lama > 0) void Haptics.vibrate({ duration: Math.min(lama, 1000) }).catch(() => undefined);
      return true;
    },
  });
}

let terpasang = false;
export function pasangBerkasAsli() {
  if (terpasang || typeof window === 'undefined' || !adaBerkas()) return;
  terpasang = true;
  pasangUnduhan();
  pasangBagikan();
  pasangGetar();
  window.print = () => void Berkas.cetak({ judul: document.title || 'Leosiqra' }).catch(() => undefined);
}

export function cetakHtml(judul: string, html: string): boolean {
  if (adaBerkas()) {
    void Berkas.cetak({ judul, html }).catch(() => undefined);
    return true;
  }
  const jendela = window.open('', '_blank');
  if (!jendela) return false;
  jendela.document.write(
    html.replace(
      '</body>',
      '<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script></body>',
    ),
  );
  jendela.document.close();
  return true;
}

export const lolosHtml = (teks: string) =>
  teks.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
