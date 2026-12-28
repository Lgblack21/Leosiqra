'use client';

import { cloudflareApi } from '@/lib/cloudflare-api';
import { pakaiDataApi, type HariLibur } from '@/lib/hariLibur';

let muat: Promise<void> | null = null;
export function muatHariLibur() {
  if (muat) return muat;
  const y = new Date().getFullYear();
  muat = Promise.all(
    [y, y + 1].map((tahun) =>
      cloudflareApi<{ items: HariLibur[] }>(`/api/member/libur?tahun=${tahun}`)
        .then((r) => pakaiDataApi(tahun, r.items))
        .catch(() => {}),
    ),
  ).then(() => {});
  return muat;
}
