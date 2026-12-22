'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, ShieldCheck, Smartphone, History, KeyRound, Loader2 } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { Modal } from '@/components/ui/Modal';

// Data member untuk admin — termasuk bahan verifikasi identitas (mis. sebelum membantu member
// yang tidak bisa menerima kode email). Server sengaja TIDAK mengirim sandi, PIN, kode OTP,
// saldo, atau nominal transaksi; yang tampil hanya hal yang bisa ditanyakan balik ke member.

export type MemberDetailRow = {
  id: string;
  name?: string;
  email: string;
  whatsapp?: string | null;
  created_at?: string | null;
};

type Verifikasi = {
  username: string | null;
  terdaftar: string | null;
  metodeMasuk: 'google' | 'sandi' | null;
  perangkat: { label: string; masuk: string; terakhirAktif: string; permanen: boolean }[];
  rekening: { name: string; type: string | null }[];
  transaksi: { jumlah: number; terakhirDicatat: string | null };
  riwayatAdmin: { admin_email: string; action: string; note: string; timestamp: string }[];
};

type Detail = {
  item: {
    name?: string;
    email: string;
    whatsapp?: string | null;
    plan?: string;
    paket?: string | null;
    status?: string;
    expired_at?: string | null;
    has_2fa?: number;
  } | null;
  verifikasi: Verifikasi;
};

export const waLink = (n?: string | null) => {
  const d = String(n ?? '')
    .replace(/\D/g, '')
    .replace(/^0/, '62');
  return d.length >= 9 ? `https://wa.me/${d}` : null;
};

const tgl = (iso?: string | null, jam = false) =>
  iso
    ? new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(jam ? { hour: '2-digit', minute: '2-digit' } : {}),
        timeZone: 'Asia/Jakarta',
      }).format(new Date(iso))
    : '-';

function Baris({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <span className="fs-12 font-bold text-slate-400">{label}</span>
      <span className="text-right fs-13 font-bold text-slate-800 break-all">{children}</span>
    </div>
  );
}

export function MemberDetail({ row, onClose }: { row: MemberDetailRow | null; onClose: () => void }) {
  return (
    <Modal isOpen={Boolean(row)} onClose={onClose} title={row?.name || row?.email || 'Member'} maxWidth="max-w-lg">
      {row ? <Isi key={row.id} row={row} /> : null}
    </Modal>
  );
}

function Isi({ row }: { row: MemberDetailRow }) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let aktif = true;
    cloudflareApi<Detail>(`/api/admin/users/${encodeURIComponent(row.id)}`, { cache: 'no-store' })
      .then((d) => aktif && setData(d))
      .catch((e) => aktif && setError(e instanceof Error ? e.message : 'Gagal memuat data member.'));
    return () => {
      aktif = false;
    };
  }, [row]);

  const v = data?.verifikasi;
  const item = data?.item;
  const wa = item?.whatsapp ?? row.whatsapp ?? null;
  const waHref = waLink(wa);

  return (
    <>
      {error ? <p className="fs-13 font-bold text-rose-600">{error}</p> : null}
      {!data && !error ? <p className="fs-13 text-slate-400">Memuat…</p> : null}
      {data && v ? (
        <div className="space-y-5">
          <section className="divide-y divide-slate-100 rounded-2xl border border-slate-100 px-4">
            <Baris label="Nama">{item?.name || '-'}</Baris>
            <Baris label="Email">{item?.email || row.email}</Baris>
            <Baris label="WhatsApp">
              {waHref ? (
                <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-emerald-600 underline">
                  <MessageCircle size={13} /> {wa}
                </a>
              ) : (
                <span className="text-slate-300 italic">belum diisi</span>
              )}
            </Baris>
            <Baris label="Username">{v.username || '-'}</Baris>
            <Baris label="Terdaftar">{tgl(v.terdaftar)}</Baris>
            <Baris label="Masuk pakai">{v.metodeMasuk === 'google' ? 'Google' : v.metodeMasuk === 'sandi' ? 'Email & sandi' : '-'}</Baris>
            <Baris label="Verifikasi 2 langkah">
              {item?.has_2fa ? (
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <ShieldCheck size={13} /> aktif
                </span>
              ) : (
                'tidak aktif'
              )}
            </Baris>
            <Baris label="Paket">
              {item?.paket || item?.plan || '-'} · {item?.status || '-'}
            </Baris>
          </section>

          <section>
            <h3 className="mb-2 fs-11 font-black uppercase tracking-widest text-slate-400">Bahan tanya balik ke member</h3>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 px-4">
              <Baris label="Nama rekening">
                {v.rekening.length ? v.rekening.map((a) => a.name).join(', ') : '-'}
              </Baris>
              <Baris label="Jumlah catatan">{v.transaksi.jumlah.toLocaleString('id-ID')}</Baris>
              <Baris label="Terakhir mencatat">{tgl(v.transaksi.terakhirDicatat, true)}</Baris>
            </div>
            <p className="mt-2 fs-11 text-slate-400">
              Tanyakan dulu ke member (jangan sebutkan jawabannya): email & nomor WA terdaftar, nama rekening, kapan terakhir
              mencatat. Hubungi lewat nomor WA terdaftar, bukan nomor yang baru diberikan.
            </p>
          </section>

          <section>
            <h3 className="mb-2 flex items-center gap-1.5 fs-11 font-black uppercase tracking-widest text-slate-400">
              <Smartphone size={12} /> Perangkat yang masuk ({v.perangkat.length})
            </h3>
            <ul className="space-y-1.5">
              {v.perangkat.length === 0 ? <li className="fs-12 text-slate-400">Tidak ada.</li> : null}
              {v.perangkat.map((d, i) => (
                <li key={i} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 fs-12">
                  <span className="font-bold text-slate-700">
                    {d.label}
                    {d.permanen ? <span className="ml-1 fs-10 text-slate-400">(aplikasi)</span> : null}
                  </span>
                  <span className="text-slate-400">aktif {tgl(d.terakhirAktif, true)}</span>
                </li>
              ))}
            </ul>
          </section>

          <IzinHpBaru userId={row.id} />

          {v.riwayatAdmin.length ? (
            <section>
              <h3 className="mb-2 flex items-center gap-1.5 fs-11 font-black uppercase tracking-widest text-slate-400">
                <History size={12} /> Riwayat tindakan admin
              </h3>
              <ul className="space-y-1.5">
                {v.riwayatAdmin.map((l, i) => (
                  <li key={i} className="rounded-xl bg-slate-50 px-3 py-2 fs-12 text-slate-600">
                    <span className="font-bold">{l.action}</span> · {l.note}
                    <span className="block fs-11 text-slate-400">
                      {l.admin_email} · {tgl(l.timestamp, true)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

// Bantu member yang tidak bisa menerima kode email (mis. HP lama hilang & email tidak bisa dibuka):
// izin sekali pakai 30 menit untuk masuk dari HP/perangkat baru. Admin wajib mencentang minimal 3
// pemeriksaan identitas yang cocok dan menulis catatan; semuanya tercatat di riwayat admin.
const CEK: { id: string; label: string }[] = [
  { id: 'wa_terdaftar', label: 'Dihubungi lewat nomor WA terdaftar' },
  { id: 'email_terdaftar', label: 'Member menyebut email terdaftar dengan benar' },
  { id: 'nama_rekening', label: 'Member menyebut nama rekening/dompet dengan benar' },
  { id: 'terakhir_mencatat', label: 'Member tahu kira-kira kapan terakhir mencatat' },
  { id: 'tanggal_daftar', label: 'Member tahu kira-kira kapan mendaftar' },
];

function IzinHpBaru({ userId }: { userId: string }) {
  const [buka, setBuka] = useState(false);
  const [cek, setCek] = useState<string[]>([]);
  const [catatan, setCatatan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState<{ ok: boolean; teks: string } | null>(null);

  const kirim = async () => {
    setSibuk(true);
    setHasil(null);
    try {
      await cloudflareApi(`/api/admin/users/${encodeURIComponent(userId)}/izin-perangkat`, {
        method: 'POST',
        json: { cek, catatan },
      });
      setHasil({ ok: true, teks: 'Izin aktif 30 menit, sekali pakai. Minta member masuk sekarang dari HP barunya.' });
      setCek([]);
      setCatatan('');
    } catch (e) {
      setHasil({ ok: false, teks: e instanceof Error ? e.message : 'Gagal memberi izin.' });
    } finally {
      setSibuk(false);
    }
  };

  if (!buka) {
    return (
      <button
        type="button"
        onClick={() => setBuka(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 py-3 fs-13 font-bold text-amber-800"
      >
        <KeyRound size={15} /> Izinkan masuk dari HP baru
      </button>
    );
  }
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <h3 className="flex items-center gap-1.5 fs-13 font-black text-amber-900">
        <KeyRound size={14} /> Izinkan masuk dari HP baru
      </h3>
      <p className="mt-1 fs-12 leading-relaxed text-amber-900/80">
        Hanya untuk member yang tidak bisa menyetujui dari HP lama dan tidak bisa menerima kode email. Centang minimal 3 yang cocok.
        Member tetap harus masuk dengan email & sandinya sendiri.
      </p>
      <div className="mt-3 space-y-1.5">
        {CEK.map((c) => (
          <label key={c.id} className="flex items-start gap-2 fs-12 font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={cek.includes(c.id)}
              onChange={(e) => setCek((p) => (e.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)))}
              className="mt-0.5"
            />
            {c.label}
          </label>
        ))}
      </div>
      <textarea
        value={catatan}
        onChange={(e) => setCatatan(e.target.value)}
        maxLength={300}
        rows={2}
        placeholder="Catatan: lewat apa member menghubungi & apa yang dicek"
        className="mt-3 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 fs-12 outline-none"
      />
      {hasil ? <p className={`mt-2 fs-12 font-bold ${hasil.ok ? 'text-emerald-700' : 'text-rose-600'}`}>{hasil.teks}</p> : null}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => setBuka(false)} className="flex-1 rounded-xl bg-white py-2.5 fs-12 font-bold text-slate-600">
          Tutup
        </button>
        <button
          type="button"
          onClick={kirim}
          disabled={sibuk || cek.length < 3 || catatan.trim().length < 10}
          className="flex flex-1 items-center justify-center rounded-xl bg-amber-600 py-2.5 fs-12 font-bold text-white disabled:opacity-50"
        >
          {sibuk ? <Loader2 size={14} className="animate-spin" /> : 'Beri izin 30 menit'}
        </button>
      </div>
    </section>
  );
}
