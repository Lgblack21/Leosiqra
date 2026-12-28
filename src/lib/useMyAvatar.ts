'use client';

import { useEffect, useState } from 'react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import type { AvatarConfig } from '@/components/profile/LeoAvatar';
import { PROFILE_UPDATED_EVENT } from '@/components/settings/ProfileEditView';

export type MyAvatar = { name: string; photoURL: string | null; avatar: AvatarConfig | null };

export function useMyAvatar() {
  const [me, setMe] = useState<MyAvatar | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      cloudflareApi<{ user?: { name?: string; photoURL?: string | null; avatar?: AvatarConfig | null } | null }>(
        '/api/auth/me',
      )
        .then((r) => {
          if (!alive || !r.user) return;
          setMe({ name: r.user.name ?? '', photoURL: r.user.photoURL ?? null, avatar: r.user.avatar ?? null });
        })
        .catch(() => {});
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    load();
    window.addEventListener(PROFILE_UPDATED_EVENT, load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      window.removeEventListener(PROFILE_UPDATED_EVENT, load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return me;
}
