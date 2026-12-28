'use client';

import { useEffect, useState } from 'react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { homePathForDevice } from '@/lib/device';

export function useSignedInHome(): string | null {
  const [href, setHref] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    cloudflareApi<{ user?: { id?: string } | null }>('/api/auth/me')
      .then((r) => {
        if (alive && r.user?.id) setHref(homePathForDevice());
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return href;
}
