import { HalamanLegal } from '@/components/legal/HalamanLegal';
import { SYARAT } from '@/lib/legal/dokumen/syarat';
import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Syarat & Ketentuan | Leosiqra',
  description: 'Syarat memakai Leosiqra: akun, langganan, LSQ, fitur AI, refund, dan penyelesaian sengketa.',
  path: '/terms',
});

export default function TermsPage() {
  return <HalamanLegal dok={SYARAT} />;
}
