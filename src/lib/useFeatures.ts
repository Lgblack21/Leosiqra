'use client';

import { useCallback, useEffect, useState } from 'react';
import { cloudflareApi } from './cloudflare-api';
import { DEFAULT_FEATURES, normalizeFeatures, type FeatureId } from './features';

const EVENT = 'leosiqra:features-changed';
let shared: FeatureId[] | null = null;
let loading: Promise<FeatureId[]> | null = null;

const load = () => {
  loading ??= cloudflareApi<{ item?: { features?: FeatureId[] | null } }>('/api/member/preferences')
    .then((r) => (shared = normalizeFeatures(r.item?.features ?? DEFAULT_FEATURES)))
    .catch(() => {
      loading = null;
      return DEFAULT_FEATURES;
    });
  return loading;
};

let saving = 0;
const refresh = async () => {
  if (saving) return;
  try {
    const r = await cloudflareApi<{ item?: { features?: FeatureId[] | null } }>('/api/member/preferences');
    if (saving) return;
    const ids = normalizeFeatures(r.item?.features ?? DEFAULT_FEATURES);
    loading = Promise.resolve(ids);
    if (!shared || ids.join() !== shared.join()) publish(ids);
  } catch {
  }
};

const publish = (ids: FeatureId[]) => {
  shared = ids;
  window.dispatchEvent(new CustomEvent<FeatureId[]>(EVENT, { detail: ids }));
};

export function useFeatures() {
  const [active, setActive] = useState<FeatureId[]>(shared ?? DEFAULT_FEATURES);
  const [ready, setReady] = useState(shared !== null);

  useEffect(() => {
    let alive = true;
    void load().then((ids) => {
      if (!alive) return;
      setActive(ids);
      setReady(true);
    });
    const onChange = (e: Event) => setActive((e as CustomEvent<FeatureId[]>).detail);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener(EVENT, onChange);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, onChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const save = useCallback(async (next: FeatureId[]) => {
    const before = shared ?? DEFAULT_FEATURES;
    publish(next);
    saving += 1;
    try {
      await cloudflareApi('/api/member/preferences', { method: 'PUT', json: { features: next } });
    } catch (e) {
      publish(before);
      throw e;
    } finally {
      saving -= 1;
    }
  }, []);

  return { active, ready, save, refresh };
}
