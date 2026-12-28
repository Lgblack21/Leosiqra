'use client';

import { useEffect, useState } from 'react';
import { cloudflareApi } from '@/lib/cloudflare-api';

export function usePlan(skip = false) {
  const [isPro, setIsPro] = useState<boolean | null>(null);
  useEffect(() => {
    if (skip) return;
    let alive = true;
    cloudflareApi<{ user?: { plan?: string | null; expiredAt?: string | null } | null }>('/api/auth/me')
      .then((r) => {
        const u = r.user;
        const pro = u?.plan === 'PRO' && (!u.expiredAt || new Date(u.expiredAt).getTime() > Date.now());
        if (alive) setIsPro(pro);
      })
      .catch(() => alive && setIsPro(null));
    return () => {
      alive = false;
    };
  }, [skip]);
  return isPro;
}
