import type { Draft } from '@/draft/draft';
import type { DraftStore } from '@/draft/draft-store';
import { PsychGuideDb, sharedDb } from '@/storage/psych-guide-db';

/** Default IndexedDB implementation. Injected via StorageProvider; do not import directly in UI code. */
export class DexieDraftStore implements DraftStore {
  readonly db: PsychGuideDb;

  /** Omitting dbName uses the shared production singleton (single connection, avoids upgrade race); passing dbName creates an isolated database for testing. */
  constructor(dbName?: string) {
    this.db = dbName ? new PsychGuideDb(dbName) : sharedDb;
  }

  async get(instrumentId: string): Promise<Draft | undefined> {
    return this.db.drafts.get(instrumentId);
  }

  async save(draft: Draft): Promise<void> {
    await this.db.drafts.put(draft);
  }

  async delete(instrumentId: string): Promise<void> {
    await this.db.drafts.delete(instrumentId);
  }

  async list(): Promise<Draft[]> {
    return this.db.drafts.toArray();
  }
}
