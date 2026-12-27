import { HalamanLegal } from '@/components/legal/HalamanLegal';
import { REFUND } from '@/lib/legal/dokumen/pembayaran';
import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Kebijakan Refund | Leosiqra',
  description: 'Kapan pembayaran Leosiqra bisa dikembalikan, cara mengajukan, dan lama prosesnya.',
  path: '/refund-policy',
});

export default function RefundPolicyPage() {
  return <HalamanLegal dok={REFUND} />;
}
