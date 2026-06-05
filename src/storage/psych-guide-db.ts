import Dexie, { type Table } from 'dexie';
import type { BackupMeta } from '@/backup/backup';
import type { Draft } from '@/draft/draft';
import type { ResultRecord } from '@/types/result';

/** backupMeta table stores a single row; the primary key is the fixed string key. */
export interface BackupMetaRow extends BackupMeta {
  key: string;
}

/**
 * Single Dexie database definition shared by DexieHistoryStore / DexieDraftStore / DexieBackupMetaStore,
 * ensuring consistent schema across all instances connected to the same IndexedDB.
 * - results: history records, primary key id, indexed by instrumentId / completedAt.
 * - drafts: in-progress drafts, primary key instrumentId (at most one per instrument).
 * - backupMeta: singleton backup metadata, primary key key (fixed to 'singleton').
 * version(1) preserved for existing user database upgrade path; version(2) adds drafts; version(3) adds backupMeta.
 */
export class PsychGuideDb extends Dexie {
  results!: Table<ResultRecord, string>;
  drafts!: Table<Draft, string>;
  backupMeta!: Table<BackupMetaRow, string>;

  constructor(name = 'psych-guide') {
    super(name);
    this.version(1).stores({ results: 'id, instrumentId, completedAt' });
    this.version(2).stores({
      results: 'id, instrumentId, completedAt',
      drafts: 'instrumentId',
    });
    this.version(3).stores({
      results: 'id, instrumentId, completedAt',
      drafts: 'instrumentId',
      backupMeta: 'key',
    });
  }
}

/**
 * Shared production singleton: only one IndexedDB connection is opened for the whole database.
 * DexieHistoryStore / DexieDraftStore / DexieBackupMetaStore all share this instance by default.
 *
 * When each store opens its own connection, an old database (IDB v1/Dexie v1) first opened
 * by new code (v3) requires a schema upgrade; connections that open at staggered times may
 * receive a `versionchange` event and be automatically closed by Dexie, causing any pending
 * list() calls on them to fail with `DatabaseClosedError`. HistoryPage does not catch that
 * rejection, so records silently stay empty ("no history") until a remount triggers a fresh query.
 * A shared single connection means the upgrade completes sequentially within that one connection,
 * eliminating cross-connection versionchange interactions.
 * Tests pass an isolated database name via the constructor and do not use this singleton.
 */
export const sharedDb = new PsychGuideDb();
