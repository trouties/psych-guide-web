import { useCallback } from 'react';
import { nextSnoozeUntil } from '@/backup/backup';
import { downloadJson } from '@/backup/download';
import { useBackupMetaStore, useHistoryStore } from '@/storage/StorageProvider';

/**
 * Backup actions: export (download JSON + record the export) and snooze.
 * Shared between the data page and the history page reminder banner,
 * so "export now" behaves consistently; import does NOT go through here (import ≠ backup).
 */
export function useBackupActions(): {
  exportNow: () => Promise<void>;
  snooze: () => Promise<void>;
} {
  const historyStore = useHistoryStore();
  const metaStore = useBackupMetaStore();

  const exportNow = useCallback(async () => {
    const records = await historyStore.list();
    const json = await historyStore.exportAll();
    downloadJson(json);
    await metaStore.recordExport(records.length, new Date().toISOString());
  }, [historyStore, metaStore]);

  const snooze = useCallback(async () => {
    await metaStore.snooze(nextSnoozeUntil(Date.now()));
  }, [metaStore]);

  return { exportNow, snooze };
}
