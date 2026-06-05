import { useCallback, useEffect, useState } from 'react';
import { shouldRemindBackup, unbackedCount } from '@/backup/backup';
import { isStoragePersisted, persistenceSupported } from '@/backup/persistence';
import { useBackupMetaStore, useHistoryStore } from '@/storage/StorageProvider';

export type PersistState = 'persisted' | 'unpersisted' | 'unsupported';

export interface BackupStatus {
  loading: boolean;
  persistState: PersistState;
  lastExportedAt: string | null;
  unbackedCount: number;
  recordCount: number;
  shouldRemind: boolean;
}

const INITIAL: BackupStatus = {
  loading: true,
  persistState: 'unsupported',
  lastExportedAt: null,
  unbackedCount: 0,
  recordCount: 0,
  shouldRemind: false,
};

/**
 * Aggregates backup status: record count + metadata + persistence state → derived display/reminder fields.
 * Returns refresh for re-loading after export / snooze.
 */
export function useBackupStatus(): BackupStatus & { refresh: () => void } {
  const historyStore = useHistoryStore();
  const metaStore = useBackupMetaStore();
  const [state, setState] = useState<BackupStatus>(INITIAL);

  const load = useCallback(() => {
    let cancelled = false;
    void (async () => {
      const [records, meta, persisted] = await Promise.all([
        historyStore.list(),
        metaStore.get(),
        isStoragePersisted(),
      ]);
      if (cancelled) return;
      const recordCount = records.length;
      const persistState: PersistState = !persistenceSupported()
        ? 'unsupported'
        : persisted
          ? 'persisted'
          : 'unpersisted';
      setState({
        loading: false,
        persistState,
        lastExportedAt: meta.lastExportedAt,
        unbackedCount: unbackedCount(recordCount, meta),
        recordCount,
        shouldRemind: shouldRemindBackup(recordCount, meta, Date.now()),
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [historyStore, metaStore]);

  useEffect(() => load(), [load]);

  const refresh = useCallback(() => {
    load();
  }, [load]);

  return { ...state, refresh };
}
