import 'fake-indexeddb/auto';
import { DexieHistoryStore } from '@/storage/dexie-history-store';
import { runHistoryStoreContract } from '@/storage/history-store.contract';

let counter = 0;
// Each contract test case needs a fresh empty database: isolate with a unique database name.
runHistoryStoreContract('Dexie', () => new DexieHistoryStore(`test-db-${counter++}`));
