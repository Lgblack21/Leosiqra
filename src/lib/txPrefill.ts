import { toAppUrl } from '@/lib/appUrl';

export type TxPrefill = { amount: number; note: string; key: number };

const EVENT = 'leosiqra:tx-prefill';
let pending: { prefill: TxPrefill | null } | null = null;
let hostMounted = false;

export function parseQuickInputUrl(url: string): { amount: number; note: string } | null {
  if (!url.startsWith('/input-cepat')) return null;
  const teks = new URLSearchParams(url.split('?')[1] ?? '').get('teks')?.trim() ?? '';
  const m = /^(.*\S)\s+(\d{1,15})$/.exec(teks);
  const amount = m ? Number(m[2]) : 0;
  if (!m || !Number.isSafeInteger(amount) || amount <= 0) return null;
  return { amount, note: m[1].slice(0, 200) };
}

export function takeTxPrefill(): { prefill: TxPrefill | null } | null {
  const p = pending;
  pending = null;
  return p;
}

export function bindTxPrefillHost(onPrefill: () => void) {
  hostMounted = true;
  window.addEventListener(EVENT, onPrefill);
  return () => {
    hostMounted = false;
    window.removeEventListener(EVENT, onPrefill);
  };
}

function bukaSheet(prefill: TxPrefill | null, push: (href: string) => void) {
  pending = { prefill };
  if (hostMounted) window.dispatchEvent(new Event(EVENT));
  else push('/app');
}

export const bukaCatat = (push: (href: string) => void) => bukaSheet(null, push);

export function openAppNotificationUrl(url: string, push: (href: string) => void) {
  const target = toAppUrl(url);
  const prefill = parseQuickInputUrl(target);
  if (prefill) {
    bukaSheet({ ...prefill, key: Date.now() }, push);
    return;
  }
  if (target.startsWith('/input-cepat')) window.location.href = target;
  else push(target);
}
