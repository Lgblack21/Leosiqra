import { HalamanLegal } from '@/components/legal/HalamanLegal';
import { LSQ_POLICY } from '@/lib/legal/dokumen/pembayaran';
import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Kebijakan LSQ | Leosiqra',
  description: 'Cara mendapat dan memakai Leosiqra Coin (LSQ), riwayat saldo, masa berlaku, dan refund.',
  path: '/lsq-policy',
});

export default function LsqPolicyPage() {
  return <HalamanLegal dok={LSQ_POLICY} />;
}
