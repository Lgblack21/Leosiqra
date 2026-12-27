'use client';

import { useState } from 'react';
import { Landmark, Loader2, Save } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { rapikanPengelola, type Pengelola } from '@/lib/legal/pengelola';

const KOLOM: { k: keyof Pengelola; label: string; contoh: string; ket: string }[] = [
  { k: 'nama', label: 'Nama pengelola', contoh: 'Sesuai NIB', ket: 'Nama perorangan yang tertulis di NIB.' },
  { k: 'nib', label: 'NIB', contoh: '13 angka', ket: 'Cek di oss.go.id. Harus 13 angka tanpa spasi.' },
  { k: 'alamat', label: 'Alamat korespondensi', contoh: 'Jalan, kota, kode pos', ket: 'Tampil ke semua orang. Boleh alamat surat, tidak harus rumah.' },
  { k: 'emailPrivasi', label: 'Email privasi', contoh: 'support@leosiqra.com', ket: 'Harus @leosiqra.com dan sudah aktif di Email Routing. Kosong berarti support@leosiqra.com.' },
  { k: 'telepon', label: 'Telepon / WhatsApp', contoh: '08xx', ket: 'Nomor untuk pengaduan. Tampil ke semua orang.' },
  { k: 'pse', label: 'Nomor tanda daftar PSE', contoh: 'Kosongkan kalau belum terbit', ket: 'Isi hanya kalau tanda daftar dari Komdigi sudah terbit.' },
];

/** Identitas yang tampil di /privacy, /terms, /contact, dan dokumen legal lain. Hanya superadmin (diperiksa server). */
export function FormPengelola({ awal, tersimpan }: { awal?: Pengelola; tersimpan: (p: Pengelola) => void }) {
  const [isi, setIsi] = useState<Pengelola>(() => rapikanPengelola(awal));
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);

  const simpan = async () => {
    const bersih = rapikanPengelola(isi);
    const salah = KOLOM.filter(({ k }) => isi[k].trim() && !bersih[k]).map((c) => c.label);
    if (salah.length) return setPesan({ ok: false, teks: `Format belum benar: ${salah.join(', ')}.` });
    setSibuk(true);
    try {
      await cloudflareApi('/api/admin/settings', { method: 'PUT', json: { pengelola: bersih } });
      setIsi(bersih);
      tersimpan(bersih);
      setPesan({ ok: true, teks: 'Tersimpan. Halaman legal ikut berubah paling lama 5 menit lagi.' });
    } catch (e) {
      setPesan({ ok: false, teks: e instanceof Error ? e.message : 'Gagal menyimpan. Coba lagi.' });
    } finally {
      setSibuk(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void simpan();
      }}
      className="space-y-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Landmark size={18} />
        </div>
        <div>
          <h3 className="text-sm font-black text-slate-900">Identitas Pengelola</h3>
          <p className="fs-12 text-slate-500">
            Tampil di semua halaman legal dan bisa dibaca siapa saja. Yang kosong ditulis “Belum dilengkapi”.
          </p>
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {KOLOM.map(({ k, label, contoh, ket }) => {
          const props = {
            id: `pengelola-${k}`,
            value: isi[k],
            placeholder: contoh,
            'aria-describedby': `pengelola-${k}-ket`,
            onChange: (e: { target: { value: string } }) => setIsi({ ...isi, [k]: e.target.value }),
            className:
              'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 fs-14 font-medium outline-none focus:ring-2 focus:ring-indigo-500/30',
          };
          return (
            <div key={k} className="space-y-1.5">
              <label htmlFor={props.id} className="fs-12 font-bold text-slate-700">
                {label}
              </label>
              {k === 'alamat' ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
              <p id={props['aria-describedby']} className="fs-12 text-slate-500">
                {ket}
              </p>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-4">
        {pesan && (
          <p role="status" className={`fs-14 ${pesan.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
            {pesan.teks}
          </p>
        )}
        <button
          type="submit"
          disabled={sibuk}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 fs-12 font-black text-white hover:bg-emerald-600 disabled:opacity-60"
        >
          {sibuk ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Simpan identitas
        </button>
      </div>
    </form>
  );
}
