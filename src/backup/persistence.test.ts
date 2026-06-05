import { afterEach, describe, expect, it, vi } from 'vitest';
import { InMemoryBackupMetaStore } from '@/backup/in-memory-backup-meta-store';
import {
  ensurePersistenceRequested,
  isStoragePersisted,
  persistenceSupported,
  requestStoragePersist,
} from '@/backup/persistence';

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubStorage(persist: () => Promise<boolean>, persisted: () => Promise<boolean>) {
  vi.stubGlobal('navigator', { storage: { persist, persisted } });
}

describe('persistenceSupported', () => {
  it('navigator.storage.persist is present → true', () => {
    stubStorage(
      () => Promise.resolve(true),
      () => Promise.resolve(false),
    );
    expect(persistenceSupported()).toBe(true);
  });
  it('no storage property → false', () => {
    vi.stubGlobal('navigator', {});
    expect(persistenceSupported()).toBe(false);
  });
});

describe('ensurePersistenceRequested', () => {
  it('not persisted → calls persist and marks persistRequested', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    stubStorage(persist, () => Promise.resolve(false));
    const store = new InMemoryBackupMetaStore();
    await ensurePersistenceRequested(store);
    expect(persist).toHaveBeenCalledTimes(1);
    expect((await store.get()).persistRequested).toBe(true);
  });

  it('already persisted → does not call persist, but still marks persistRequested', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    stubStorage(persist, () => Promise.resolve(true));
    const store = new InMemoryBackupMetaStore();
    await ensurePersistenceRequested(store);
    expect(persist).not.toHaveBeenCalled();
    expect((await store.get()).persistRequested).toBe(true);
  });

  it('persistRequested already true → early return, does not call persist again', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    stubStorage(persist, () => Promise.resolve(false));
    const store = new InMemoryBackupMetaStore();
    await store.markPersistRequested();
    await ensurePersistenceRequested(store);
    expect(persist).not.toHaveBeenCalled();
  });

  it('persistent storage not supported → no-op, does not throw', async () => {
    vi.stubGlobal('navigator', {});
    const store = new InMemoryBackupMetaStore();
    await expect(ensurePersistenceRequested(store)).resolves.toBeUndefined();
    expect((await store.get()).persistRequested).toBe(false);
  });
});

describe('isStoragePersisted / requestStoragePersist fallback', () => {
  it('returns false without throwing when unsupported', async () => {
    vi.stubGlobal('navigator', {});
    expect(await isStoragePersisted()).toBe(false);
    expect(await requestStoragePersist()).toBe(false);
  });
  it('persisted() throws → falls back to false', async () => {
    stubStorage(
      () => Promise.resolve(true),
      () => Promise.reject(new Error('denied')),
    );
    expect(await isStoragePersisted()).toBe(false);
  });
  it('persist() throws → falls back to false', async () => {
    stubStorage(
      () => Promise.reject(new Error('quota')),
      () => Promise.resolve(false),
    );
    expect(await requestStoragePersist()).toBe(false);
  });
});
