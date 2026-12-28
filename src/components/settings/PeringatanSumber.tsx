import { ShieldCheck, TriangleAlert } from 'lucide-react';

export function PeringatanSumber({ aman, peringatan }: { aman: string[]; peringatan: string }) {
  return (
    <div className="space-y-2">
      <ul className="space-y-2 rounded-2xl bg-emerald-50 p-3 fs-13 leading-relaxed text-emerald-900 ring-1 ring-emerald-200">
        {aman.map((t) => (
          <li key={t} className="flex gap-2.5">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-600" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
      <p className="flex gap-2.5 rounded-2xl bg-amber-50 p-3 fs-13 leading-relaxed text-amber-900 ring-1 ring-amber-200">
        <TriangleAlert size={17} className="mt-0.5 shrink-0 text-amber-600" />
        <span>{peringatan}</span>
      </p>
    </div>
  );
}
