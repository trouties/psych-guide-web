import { type BackupMeta, emptyBackupMeta } from '@/backup/backup';
import type { BackupMetaStore } from '@/backup/backup-meta-store';
import { PsychGuideDb, sharedDb } from '@/storage/psych-guide-db';

const KEY = 'singleton';

/** Default IndexedDB implementation. Injected via StorageProvider; do not import directly in UI code. */
export class DexieBackupMetaStore implements BackupMetaStore {
  readonly db: PsychGuideDb;

  /** Omitting dbName uses the shared production singleton (single connection, avoids upgrade race); passing dbName creates an isolated database for testing. */
  constructor(dbName?: string) {
    this.db = dbName ? new PsychGuideDb(dbName) : sharedDb;
  }

  async get(): Promise<BackupMeta> {
    const row = await this.db.backupMeta.get(KEY);
    if (!row) return emptyBackupMeta();
    const { key: _key, ...meta } = row;
    return meta;
  }

  /** Read-modify-write: preserves unchanged fields to avoid a single-field write clobbering the rest of the state.
   * Singleton metadata; concurrent writes are extremely rare so no transaction is used; wrap in db.transaction if concurrent safety is needed. */
  private async patch(p: Partial<BackupMeta>): Promise<void> {
    const cur = await this.get();
    await this.db.backupMeta.put({ key: KEY, ...cur, ...p });
  }

  async recordExport(recordCount: number, at: string): Promise<void> {
    await this.patch({ lastExportedAt: at, recordCountAtLastExport: recordCount });
  }

  async snooze(until: string): Promise<void> {
    await this.patch({ snoozeUntil: until });
  }

  async markPersistRequested(): Promise<void> {
    await this.patch({ persistRequested: true });
  }
}
