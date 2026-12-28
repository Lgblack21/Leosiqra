'use client';

import { useEffect } from 'react';
import { cloudflareApi } from './cloudflare-api';
import { notifyCollectionChanged } from './cf-firestore';
import { reloadCategoryPrefs } from './categoryEmoji';

let started = false;

export function useCategoryTemplateSync() {
  useEffect(() => {
    if (started) return;
    started = true;
    cloudflareApi<{ applied?: boolean }>('/api/member/categories/template', { method: 'POST' })
      .then((r) => {
        if (!r.applied) return;
        notifyCollectionChanged('categories');
        void reloadCategoryPrefs();
      })
      .catch(() => {
        started = false;
      });
  }, []);
}
