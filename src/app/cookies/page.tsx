import { HalamanLegal } from '@/components/legal/HalamanLegal';
import { COOKIE } from '@/lib/legal/dokumen/cookie';
import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Kebijakan Cookie | Leosiqra',
  description: 'Cookie yang dipakai Leosiqra, fungsinya, masa berlakunya, dan cara mengaturnya.',
  path: '/cookies',
});

export default function CookiesPage() {
  return <HalamanLegal dok={COOKIE} />;
}
