import type { BackupMetaStore } from '@/backup/backup-meta-store';

/** Whether navigator.storage.persist is available (safe check for SSR / older browsers). */
export function persistenceSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.storage?.persist === 'function' &&
    typeof navigator.storage?.persisted === 'function'
  );
}

/** Whether storage is currently persisted; falls back to false when unsupported or on error. */
export async function isStoragePersisted(): Promise<boolean> {
  if (!persistenceSupported()) return false;
  try {
    return await navigator.storage.persisted();
  } catch {
    return false;
  }
}

/** Requests persistent storage; falls back to false when unsupported or on error. */
export async function requestStoragePersist(): Promise<boolean> {
  if (!persistenceSupported()) return false;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

/**
 * Called on the first history write: if persistence has not been requested yet and storage
 * is not already persisted, request it once; regardless of the outcome, marks persistRequested
 * to avoid repeated permission prompts (Firefox). No-op when persistent storage is unsupported.
 */
export async function ensurePersistenceRequested(store: BackupMetaStore): Promise<void> {
  if (!persistenceSupported()) return;
  const meta = await store.get();
  if (meta.persistRequested) return;
  if (!(await isStoragePersisted())) {
    await requestStoragePersist();
  }
  await store.markPersistRequested();
}
