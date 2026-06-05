import 'fake-indexeddb/auto';
import { runBackupMetaStoreContract } from '@/backup/backup-meta-store.contract';
import { DexieBackupMetaStore } from '@/backup/dexie-backup-meta-store';

let counter = 0;
// Each contract test case needs a fresh empty database: isolate with a unique database name.
runBackupMetaStoreContract('Dexie', () => new DexieBackupMetaStore(`test-backup-db-${counter++}`));
