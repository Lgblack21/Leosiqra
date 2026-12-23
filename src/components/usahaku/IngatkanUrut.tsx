'use client';

import { useState } from 'react';
import { Check, MessageCircle } from 'lucide-react';
import { cn, formatIDR } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Ingatkan semua yang telat, satu per satu: WhatsApp tidak mengizinkan kirim massal dari luar, jadi tiap ketukan membuka
// chat orang berikutnya dengan pesan yang sudah terisi. Yang sudah dibuka hari ini diingat di perangkat ini.
export type OrangTelat = { id: string; nama: string; wa: string | null; ket: string; tagihan: number; pesan: string };
const nomor = (wa: string | null) => {
  const n = (wa ?? '').replace(/\D/g, '').replace(/^0/, '62');
  return n.length >= 9 ? n : '';
};

export function IngatkanUrut({ kunci, list, onDone }: { kunci: string; list: OrangTelat[]; onDone: () => void }) {
  const { tr } = useTeks();
  const simpanan = 'leosiqra:ingatkan';
  const [sudah, setSudah] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(simpanan) || 'null');
      return v?.kunci === kunci && Array.isArray(v.id) ? v.id : [];
    } catch {
      return [];
    }
  });
  const tandai = (id: string) => {
    const baru = [...new Set([...sudah, id])];
    setSudah(baru);
    try {
      localStorage.setItem(simpanan, JSON.stringify({ kunci, id: baru }));
    } catch {
      /* penyimpanan penuh → cukup di layar ini */
    }
  };
  const bisa = list.filter((o) => nomor(o.wa));
  const tanpa = list.filter((o) => !nomor(o.wa));
  const berikut = bisa.find((o) => !sudah.includes(o.id));
  const n = bisa.filter((o) => sudah.includes(o.id)).length;
  const link = (o: OrangTelat) => `https://wa.me/${nomor(o.wa)}?text=${encodeURIComponent(o.pesan)}`;
  return (
    <div className="space-y-4">
      {berikut ? (
        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
          <p className="fs-12 font-semibold text-slate-500 dark:text-slate-400">
            {tr('Berikutnya, {n} dari {m}', { n: n + 1, m: bisa.length })}
          </p>
          <p className="mt-0.5 fs-17 font-extrabold text-slate-900 dark:text-white">{berikut.nama}</p>
          <p className="mt-2 whitespace-pre-wrap break-words fs-13 leading-relaxed text-slate-600 dark:text-slate-300">{berikut.pesan}</p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => tandai(berikut.id)} className="h-12 rounded-xl bg-white px-4 fs-13 font-bold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
              {tr('Lewati')}
            </button>
            <a
              href={link(berikut)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => tandai(berikut.id)}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 fs-14 font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle size={17} /> {tr('Buka WhatsApp')}
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl bg-emerald-50 p-4 text-center dark:bg-emerald-500/10">
          <p className="fs-14 font-bold text-emerald-900 dark:text-emerald-100">{bisa.length ? tr('Semua yang punya nomor WA sudah dibuka hari ini.') : tr('Belum ada nomor WA yang bisa dihubungi.')}</p>
          <button type="button" onClick={onDone} className="h-11 rounded-xl bg-emerald-600 px-6 fs-13 font-bold text-white hover:bg-emerald-700">
            {tr('Selesai')}
          </button>
        </div>
      )}
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {[...bisa, ...tanpa].map((o) => {
          const beres = sudah.includes(o.id);
          return (
            <li key={o.id} className="flex items-center gap-3 py-2.5">
              <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', beres ? 'bg-emerald-600 text-white' : 'ring-1 ring-slate-300 dark:ring-slate-600')}>{beres && <Check size={14} strokeWidth={3} />}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate fs-14 font-bold text-slate-900 dark:text-white">{o.nama}</span>
                <span className="block fs-12 text-slate-500 dark:text-slate-400">
                  {o.ket}, {formatIDR(o.tagihan)}
                </span>
              </span>
              {nomor(o.wa) ? (
                beres && (
                  <a href={link(o)} target="_blank" rel="noopener noreferrer" className="shrink-0 py-2 fs-12 font-bold text-emerald-700 dark:text-emerald-300">
                    {tr('Buka lagi')}
                  </a>
                )
              ) : (
                <span className="shrink-0 fs-12 text-slate-500 dark:text-slate-400">{tr('tanpa nomor WA')}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
