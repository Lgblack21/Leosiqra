import { HalamanLegal } from '@/components/legal/HalamanLegal';
import { PEMBAYARAN } from '@/lib/legal/dokumen/pembayaran';
import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Kebijakan Pembayaran | Leosiqra',
  description: 'Metode pembayaran, pemeriksaan, bukti transaksi, dan langkah kalau pembayaran bermasalah.',
  path: '/payment-policy',
});

export default function PaymentPolicyPage() {
  return <HalamanLegal dok={PEMBAYARAN} />;
}
