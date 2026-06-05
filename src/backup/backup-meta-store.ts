import type { BackupMeta } from '@/backup/backup';

/**
 * Abstract backup metadata store, following the same pattern as HistoryStore / DraftStore:
 * in-memory (tests) + Dexie (production), sharing a contract test suite, injected via StorageProvider.
 * Singleton semantics: there is always exactly one metadata record.
 */
export interface BackupMetaStore {
  /** Retrieves metadata; returns emptyBackupMeta() if none exists. */
  get(): Promise<BackupMeta>;
  /** Records an export: sets lastExportedAt and the record-count baseline. */
  recordExport(recordCount: number, at: string): Promise<void>;
  /** Sets the snooze deadline. */
  snooze(until: string): Promise<void>;
  /** Marks persist as having been requested. */
  markPersistRequested(): Promise<void>;
}
