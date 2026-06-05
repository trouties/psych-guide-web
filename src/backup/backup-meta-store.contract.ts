import { describe, expect, it } from 'vitest';
import { emptyBackupMeta } from '@/backup/backup';
import type { BackupMetaStore } from '@/backup/backup-meta-store';

/** Runs the full contract suite against a BackupMetaStore implementation. `makeStore` returns a fresh empty instance each time. */
export function runBackupMetaStoreContract(name: string, makeStore: () => BackupMetaStore): void {
  describe(`BackupMetaStore contract: ${name}`, () => {
    it('initial get → empty metadata', async () => {
      const s = makeStore();
      expect(await s.get()).toEqual(emptyBackupMeta());
    });

    it('get after recordExport → updated time and baseline', async () => {
      const s = makeStore();
      await s.recordExport(6, '2026-06-02T10:00:00.000Z');
      const m = await s.get();
      expect(m.lastExportedAt).toBe('2026-06-02T10:00:00.000Z');
      expect(m.recordCountAtLastExport).toBe(6);
    });

    it('get after snooze → updated snoozeUntil', async () => {
      const s = makeStore();
      await s.snooze('2026-06-09T10:00:00.000Z');
      expect((await s.get()).snoozeUntil).toBe('2026-06-09T10:00:00.000Z');
    });

    it('get after markPersistRequested → persistRequested is true', async () => {
      const s = makeStore();
      await s.markPersistRequested();
      expect((await s.get()).persistRequested).toBe(true);
    });

    it('multiple writes accumulate without erasing each other', async () => {
      const s = makeStore();
      await s.markPersistRequested();
      await s.recordExport(3, '2026-06-02T10:00:00.000Z');
      await s.snooze('2026-06-09T10:00:00.000Z');
      const m = await s.get();
      expect(m.persistRequested).toBe(true);
      expect(m.recordCountAtLastExport).toBe(3);
      expect(m.snoozeUntil).toBe('2026-06-09T10:00:00.000Z');
    });
  });
}
