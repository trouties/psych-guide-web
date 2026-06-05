import { createContext, type ReactNode, useContext } from 'react';
import type { BackupMetaStore } from '@/backup/backup-meta-store';
import { DexieBackupMetaStore } from '@/backup/dexie-backup-meta-store';
import { DexieDraftStore } from '@/draft/dexie-draft-store';
import type { DraftStore } from '@/draft/draft-store';
import { DexieHistoryStore } from '@/storage/dexie-history-store';
import type { HistoryStore } from '@/storage/history-store';

const StorageContext = createContext<HistoryStore | null>(null);
const DraftContext = createContext<DraftStore | null>(null);
const BackupMetaContext = createContext<BackupMetaStore | null>(null);

/** Default singleton (production): shared across the entire app. */
const defaultStore = new DexieHistoryStore();
const defaultDraftStore = new DexieDraftStore();
const defaultBackupMetaStore = new DexieBackupMetaStore();

/** Injects stores. Tests can pass InMemory implementations to override. */
export function StorageProvider({
  store = defaultStore,
  draftStore = defaultDraftStore,
  backupMetaStore = defaultBackupMetaStore,
  children,
}: {
  store?: HistoryStore;
  draftStore?: DraftStore;
  backupMetaStore?: BackupMetaStore;
  children: ReactNode;
}) {
  return (
    <StorageContext.Provider value={store}>
      <DraftContext.Provider value={draftStore}>
        <BackupMetaContext.Provider value={backupMetaStore}>{children}</BackupMetaContext.Provider>
      </DraftContext.Provider>
    </StorageContext.Provider>
  );
}

/** UI accesses the history store via this hook; throws if used outside <StorageProvider>. */
export function useHistoryStore(): HistoryStore {
  const store = useContext(StorageContext);
  if (!store) throw new Error('useHistoryStore must be used inside <StorageProvider>');
  return store;
}

/** UI accesses the draft store via this hook; throws if used outside <StorageProvider>. */
export function useDraftStore(): DraftStore {
  const store = useContext(DraftContext);
  if (!store) throw new Error('useDraftStore must be used inside <StorageProvider>');
  return store;
}

/** UI accesses the backup meta store via this hook; throws if used outside <StorageProvider>. */
export function useBackupMetaStore(): BackupMetaStore {
  const store = useContext(BackupMetaContext);
  if (!store) throw new Error('useBackupMetaStore must be used inside <StorageProvider>');
  return store;
}
