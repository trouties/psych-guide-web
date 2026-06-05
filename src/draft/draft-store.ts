import type { Draft } from '@/draft/draft';

/**
 * Abstract draft store, following the same pattern as HistoryStore: in-memory (tests) + Dexie (production),
 * sharing a single contract test suite, injected at runtime via StorageProvider.
 * At most one draft per instrumentId; save is an upsert (overwrites existing).
 */
export interface DraftStore {
  get(instrumentId: string): Promise<Draft | undefined>;
  save(draft: Draft): Promise<void>;
  delete(instrumentId: string): Promise<void>;
  /** All drafts (unfiltered for validity); the library badge uses this plus each instrument's current version to determine valid drafts. */
  list(): Promise<Draft[]>;
}
