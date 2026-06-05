import { runBackupMetaStoreContract } from '@/backup/backup-meta-store.contract';
import { InMemoryBackupMetaStore } from '@/backup/in-memory-backup-meta-store';

runBackupMetaStoreContract('InMemory', () => new InMemoryBackupMetaStore());
