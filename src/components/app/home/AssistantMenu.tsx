'use client';

import Link from 'next/link';
import { BarChart3, MessageCircle, ScanLine, Mic } from 'lucide-react';
import { lightTap } from '@/lib/haptics';

// Akses cepat di Beranda — ikon berbingkai (.app-ikon), warna per fitur.
const ITEMS = [
  {
    icon: MessageCircle,
    label: 'Chat AI',
    href: '/app/assistant/chat',
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
  },
  {
    icon: ScanLine,
    label: 'Scan Struk',
    href: '/app/assistant/scan',
    color: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
  },
  {
    icon: Mic,
    label: 'Voice',
    href: '/app/assistant/voice',
    color: 'bg-pink-50 text-pink-600 dark:bg-pink-500/10 dark:text-pink-400',
  },
  {
    icon: BarChart3,
    label: 'Statistik',
    href: '/app/statistics',
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  },
] as const;

export function AssistantMenu() {
  return (
    <div className="rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 pb-5">
      <h2 className="mb-4 px-1 text-sm font-black text-slate-900 dark:text-white">Akses cepat</h2>
      <div className="grid grid-cols-4 gap-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={lightTap}
              className="app-tekan flex flex-col items-center gap-2"
            >
              <span className={`app-ikon flex h-[52px] w-[52px] items-center justify-center rounded-[18px] ${item.color}`}>
                <Icon size={22} strokeWidth={2.1} />
              </span>
              <span className="fs-11 font-bold text-slate-700 dark:text-slate-300">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
