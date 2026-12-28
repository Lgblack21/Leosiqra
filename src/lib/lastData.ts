import { auth } from './cf-client';

const store = new Map<string, { uid: string; data: unknown }>();

export function rememberLast<T>(key: string, data: T): T {
  const uid = auth.currentUser?.uid;
  if (uid) store.set(key, { uid, data });
  return data;
}

export function peekLast<T>(key: string): T | undefined {
  const uid = auth.currentUser?.uid;
  const hit = store.get(key);
  if (!uid || !hit || hit.uid !== uid) return undefined;
  return hit.data as T;
}
