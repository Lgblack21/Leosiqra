'use client';

import type { ReactNode } from 'react';
import { Banknote, CreditCard, Nfc } from 'lucide-react';
import { LogoImage } from '@/components/ui/LogoImage';
import { getCardGradientClass } from '@/lib/cardColors';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

export function NetworkMark({ network }: { network?: string }) {
  if (network === 'visa') return <span className="fsh-20 font-black italic tracking-tight">VISA</span>;
  if (network === 'mastercard')
    return (
      <span className="flex" aria-label="Mastercard">
        <span className="h-6 w-6 rounded-full bg-[#eb001b]" />
        <span className="-ml-2.5 h-6 w-6 rounded-full bg-[#f79e1b]/90" />
      </span>
    );
  if (network === 'jcb') return <span className="fs-16 font-black tracking-wide">JCB</span>;
  if (network === 'amex')
    return <span className="rounded bg-white/20 px-1.5 fs-13 font-black tracking-wider">AMEX</span>;
  if (network === 'gpn') return <span className="fs-14 font-black tracking-wider">GPN</span>;
  return null;
}

export function CardFace({
  name,
  logoUrl,
  last4,
  network,
  color,
  chip,
  urgent,
  amountLabel,
  amount,
  overlay,
  className,
  type = 'Credit Card',
  background,
  digits,
  holder,
}: {
  name: string;
  logoUrl?: string;
  last4?: string;
  network?: string;
  color?: string;
  chip: string;
  urgent?: boolean;
  amountLabel: string;
  amount: string;
  overlay?: ReactNode;
  className?: string;
  type?: string;
  background?: string;
  digits?: string;
  holder?: string;
}) {
  const { tr } = useTeks();
  const berchip = type !== 'E-Wallet' && type !== 'Cash';
  return (
    <div
      style={background ? { background } : undefined}
      className={cn(
        'relative flex aspect-[1.586/1] flex-col justify-between overflow-hidden rounded-[20px] p-4 text-left text-white',
        !background && getCardGradientClass(color, type),
        className,
      )}
    >
      <span aria-hidden className="pointer-events-none absolute -right-14 -top-20 h-48 w-48 rounded-full bg-white/15" />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/20"
      />
      <div className="relative flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#fff]/95">
          <LogoImage
            src={logoUrl}
            alt={name}
            fallbackText={(name || 'KK').substring(0, 3).toUpperCase()}
            fallbackIcon={
              type === 'Cash' ? (
                <Banknote size={15} className="text-slate-700" />
              ) : (
                <CreditCard size={15} className="text-slate-700" />
              )
            }
            className="h-full w-full object-cover"
          />
        </span>
        <span className="min-w-0 flex-1 truncate fs-15 font-bold">{name || tr('Kartu kredit')}</span>
        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 fs-11 font-semibold',
            urgent ? 'bg-white text-rose-600' : 'bg-white/20',
          )}
        >
          {chip}
        </span>
      </div>
      <div className="relative flex items-center gap-3">
        {berchip && (
          <svg className="shrink-0" width="36" height="27" viewBox="0 0 42 32" aria-hidden>
            <rect x="0.5" y="0.5" width="41" height="31" rx="6" fill="#f5d27a" stroke="#d4a943" />
            <path
              d="M14 1v30M28 1v30M1 11h13M28 11h13M1 21h13M28 21h13M14 16h14"
              stroke="#c99a35"
              strokeWidth="1.2"
              fill="none"
            />
          </svg>
        )}
        {type === 'Cash' ? (
          <Banknote size={30} strokeWidth={1.5} className="text-white/80" aria-hidden />
        ) : (
          <span
            className={cn(
              'min-w-0 overflow-hidden whitespace-nowrap font-mono fs-15 text-white/90',
              digits ? 'tracking-[0.08em]' : 'tracking-[0.22em]',
            )}
            style={digits ? { fontSize: 'min(calc(15px * var(--fs, 1)), 4.6cqw)' } : undefined}
          >
            {digits ?? `•••• ${last4 || '····'}`}
          </span>
        )}
        {type !== 'Cash' && digits && <Nfc size={20} className="ml-auto shrink-0 text-white/70" aria-hidden />}
      </div>
      <div className="relative flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="fs-10 font-semibold uppercase tracking-[0.12em] text-white/70">{amountLabel}</p>
          <p className="truncate fs-19 font-extrabold leading-tight tabular-nums">{amount}</p>
        </div>
        {network ? (
          <NetworkMark network={network} />
        ) : (
          holder && (
            <span className="max-w-[45%] truncate fs-11 font-semibold uppercase tracking-wider text-white/80">
              {holder}
            </span>
          )
        )}
      </div>
      {overlay}
    </div>
  );
}
