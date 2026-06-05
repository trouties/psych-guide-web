import { describe, expect, it } from 'vitest';
import { DexieBackupMetaStore } from '@/backup/dexie-backup-meta-store';
import { DexieDraftStore } from '@/draft/dexie-draft-store';
import { DexieHistoryStore } from '@/storage/dexie-history-store';
import { sharedDb } from '@/storage/psych-guide-db';

/**
 * Regression: each store calling new PsychGuideDb() opens three independent connections
 * to the same IndexedDB; when an old database is first opened by new code and needs a
 * schema upgrade, connections that open at staggered times receive versionchange and are
 * automatically closed by Dexie, causing list() to fail with DatabaseClosedError →
 * HistoryPage does not catch it → history silently shows empty (recovers only after a
 * remount once the upgrade completes). Root fix = share a single connection in production.
 */
describe('shared single IndexedDB connection (avoids upgrade race)', () => {
  it('when no dbName is passed, all three default stores share the same PsychGuideDb connection', () => {
    expect(new DexieHistoryStore().db).toBe(sharedDb);
    expect(new DexieDraftStore().db).toBe(sharedDb);
    expect(new DexieBackupMetaStore().db).toBe(sharedDb);
  });

  it('when a dbName is passed, stores are independent, ensuring test isolation', () => {
    const a = new DexieHistoryStore('iso-a');
    const b = new DexieHistoryStore('iso-b');
    expect(a.db).not.toBe(b.db);
    expect(a.db).not.toBe(sharedDb);
  });
});
