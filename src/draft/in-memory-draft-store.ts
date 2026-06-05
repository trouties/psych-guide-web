import type { Draft } from '@/draft/draft';
import type { DraftStore } from '@/draft/draft-store';

/** In-memory implementation for tests and contract suites. No persistence; valid for the lifetime of the process. */
export class InMemoryDraftStore implements DraftStore {
  private drafts = new Map<string, Draft>();

  async get(instrumentId: string): Promise<Draft | undefined> {
    return this.drafts.get(instrumentId);
  }

  async save(draft: Draft): Promise<void> {
    this.drafts.set(draft.instrumentId, draft);
  }

  async delete(instrumentId: string): Promise<void> {
    this.drafts.delete(instrumentId);
  }

  async list(): Promise<Draft[]> {
    return [...this.drafts.values()];
  }
}
