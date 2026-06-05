import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextSnoozeUntil } from '@/backup/backup';
import { InMemoryBackupMetaStore } from '@/backup/in-memory-backup-meta-store';
import { useBackupActions } from '@/backup/useBackupActions';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';
import type { ResultRecord } from '@/types/result';

vi.mock('@/backup/download', () => ({ downloadJson: vi.fn() }));

import { downloadJson } from '@/backup/download';

function record(id: string): ResultRecord {
  return {
    id,
    instrumentId: 'gad-7',
    instrumentVersion: '1.0',
    completedAt: '2026-06-02T10:00:00.000Z',
    answers: { gad1: 1 },
    scores: { subscaleScores: {}, totalScore: 1 },
    interpretation: { total: 'minimal' },
  };
}

let history: InMemoryHistoryStore;
let meta: InMemoryBackupMetaStore;

beforeEach(() => {
  vi.clearAllMocks();
  history = new InMemoryHistoryStore();
  meta = new InMemoryBackupMetaStore();
});

function wrapper({ children }: { children: ReactNode }) {
  return (
    <StorageProvider store={history} draftStore={new InMemoryDraftStore()} backupMetaStore={meta}>
      {children}
    </StorageProvider>
  );
}

describe('useBackupActions', () => {
  it('exportNow → triggers download and records one export (baseline = current record count)', async () => {
    await history.save(record('a'));
    await history.save(record('b'));
    const { result } = renderHook(() => useBackupActions(), { wrapper });
    await result.current.exportNow();
    expect(downloadJson).toHaveBeenCalledTimes(1);
    const m = await meta.get();
    expect(m.recordCountAtLastExport).toBe(2);
    expect(m.lastExportedAt).not.toBeNull();
  });

  it('snooze → writes a snoozeUntil approximately 7 days from now', async () => {
    const { result } = renderHook(() => useBackupActions(), { wrapper });
    const before = Date.now();
    await result.current.snooze();
    const m = await meta.get();
    expect(m.snoozeUntil).not.toBeNull();
    const expected = Date.parse(nextSnoozeUntil(before));
    // Allow a few milliseconds of execution time jitter
    expect(Math.abs(Date.parse(m.snoozeUntil!) - expected)).toBeLessThan(2000);
  });
});
