import {
  HISTORY_SCHEMA_VERSION,
  type HistoryExport,
  type HistoryStore,
  parseHistoryExport,
} from '@/storage/history-store';
import { PsychGuideDb, sharedDb } from '@/storage/psych-guide-db';
import type { ResultRecord } from '@/types/result';

/** Default IndexedDB implementation. Injected via StorageProvider; do not import directly in UI code. */
export class DexieHistoryStore implements HistoryStore {
  readonly db: PsychGuideDb;

  /** Omitting dbName uses the shared production singleton (single connection, avoids upgrade race); passing dbName creates an isolated database for testing. */
  constructor(dbName?: string) {
    this.db = dbName ? new PsychGuideDb(dbName) : sharedDb;
  }

  async save(record: ResultRecord): Promise<void> {
    await this.db.results.put(record);
  }

  async list(): Promise<ResultRecord[]> {
    return this.db.results.orderBy('completedAt').reverse().toArray();
  }

  async byInstrument(instrumentId: string): Promise<ResultRecord[]> {
    const rows = await this.db.results.where('instrumentId').equals(instrumentId).toArray();
    return rows.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  async delete(id: string): Promise<void> {
    await this.db.results.delete(id);
  }

  async exportAll(): Promise<string> {
    const env: HistoryExport = {
      schemaVersion: HISTORY_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      records: await this.list(),
    };
    return JSON.stringify(env, null, 2);
  }

  async importAll(json: string): Promise<void> {
    const env = parseHistoryExport(json);
    await this.db.results.bulkPut(env.records);
  }
}
