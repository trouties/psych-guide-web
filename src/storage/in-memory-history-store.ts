import {
  HISTORY_SCHEMA_VERSION,
  type HistoryExport,
  type HistoryStore,
  parseHistoryExport,
} from '@/storage/history-store';
import type { ResultRecord } from '@/types/result';

/** In-memory implementation for tests and contract suites. No persistence; valid for the lifetime of the process. */
export class InMemoryHistoryStore implements HistoryStore {
  private records = new Map<string, ResultRecord>();

  async save(record: ResultRecord): Promise<void> {
    this.records.set(record.id, record);
  }

  async list(): Promise<ResultRecord[]> {
    return [...this.records.values()].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  async byInstrument(instrumentId: string): Promise<ResultRecord[]> {
    return (await this.list()).filter((r) => r.instrumentId === instrumentId);
  }

  async delete(id: string): Promise<void> {
    this.records.delete(id);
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
    for (const r of env.records) this.records.set(r.id, r);
  }
}
