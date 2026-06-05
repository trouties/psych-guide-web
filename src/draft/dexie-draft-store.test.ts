import 'fake-indexeddb/auto';
import { DexieDraftStore } from '@/draft/dexie-draft-store';
import { runDraftStoreContract } from '@/draft/draft-store.contract';

let counter = 0;
// Each contract test case needs a fresh empty database: isolate with a unique database name.
runDraftStoreContract('Dexie', () => new DexieDraftStore(`test-draft-db-${counter++}`));
