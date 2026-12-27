import { HalamanLegal } from '@/components/legal/HalamanLegal';
import { PRIVASI } from '@/lib/legal/dokumen/privasi';
import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Kebijakan Privasi | Leosiqra',
  description: 'Data apa yang diproses Leosiqra, untuk apa, siapa yang ikut memproses, berapa lama disimpan, dan cara mengendalikannya.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return <HalamanLegal dok={PRIVASI} />;
}
