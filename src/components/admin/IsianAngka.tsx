type Props = { label: string; nilai: string; ubah: (v: string) => void; rahasia?: boolean; fokus?: boolean };

export function IsianAngka({ label, nilai, ubah, rahasia = false, fokus = false }: Props) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-slate-500">{label}</span>
      <input
        type={rahasia ? 'password' : 'text'}
        inputMode="numeric"
        autoComplete={rahasia ? 'off' : 'one-time-code'}
        maxLength={6}
        autoFocus={fokus}
        value={nilai}
        onChange={(e) => ubah(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-400 font-mono tracking-[0.3em]"
      />
    </label>
  );
}
