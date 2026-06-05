import { runDraftStoreContract } from '@/draft/draft-store.contract';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';

runDraftStoreContract('InMemory', () => new InMemoryDraftStore());
