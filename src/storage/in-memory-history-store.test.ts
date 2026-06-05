import { runHistoryStoreContract } from '@/storage/history-store.contract';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';

runHistoryStoreContract('InMemory', () => new InMemoryHistoryStore());
