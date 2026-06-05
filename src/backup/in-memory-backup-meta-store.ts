import { type BackupMeta, emptyBackupMeta } from '@/backup/backup';
import type { BackupMetaStore } from '@/backup/backup-meta-store';

/** In-memory implementation for tests and contract suites. No persistence; valid for the lifetime of the process. */
export class InMemoryBackupMetaStore implements BackupMetaStore {
  private meta: BackupMeta = emptyBackupMeta();

  async get(): Promise<BackupMeta> {
    return { ...this.meta };
  }

  async recordExport(recordCount: number, at: string): Promise<void> {
    this.meta = { ...this.meta, lastExportedAt: at, recordCountAtLastExport: recordCount };
  }

  async snooze(until: string): Promise<void> {
    this.meta = { ...this.meta, snoozeUntil: until };
  }

  async markPersistRequested(): Promise<void> {
    this.meta = { ...this.meta, persistRequested: true };
  }
}
