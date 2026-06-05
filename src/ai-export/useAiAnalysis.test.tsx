import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAiAnalysis } from '@/ai-export/useAiAnalysis';
import { InMemoryBackupMetaStore } from '@/backup/in-memory-backup-meta-store';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';
import type { ResultRecord } from '@/types/result';

vi.mock('@/ai-export/share-document', () => ({
  canShareFile: vi.fn(() => false),
  shareOrDownloadDocument: vi.fn().mockResolvedValue('downloaded'),
}));

import { shareOrDownloadDocument } from '@/ai-export/share-document';

function rec(id: string): ResultRecord {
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
beforeEach(() => {
  vi.clearAllMocks();
  history = new InMemoryHistoryStore();
});

function wrapper({ children }: { children: ReactNode }) {
  return (
    <StorageProvider
      store={history}
      draftStore={new InMemoryDraftStore()}
      backupMetaStore={new InMemoryBackupMetaStore()}
    >
      {children}
    </StorageProvider>
  );
}

describe('useAiAnalysis', () => {
  it('has history → hasHistory=true', async () => {
    await history.save(rec('a'));
    const { result } = renderHook(() => useAiAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.hasHistory).toBe(true));
  });

  it('shareForAnalysis → calls share (filename .md) and records outcome', async () => {
    await history.save(rec('a'));
    const { result } = renderHook(() => useAiAnalysis(), { wrapper });
    await result.current.shareForAnalysis();
    expect(shareOrDownloadDocument).toHaveBeenCalledTimes(1);
    const filename = vi.mocked(shareOrDownloadDocument).mock.calls[0]?.[1];
    expect(filename).toMatch(/^psych-guide-ai-analysis-\d{4}-\d{2}-\d{2}\.md$/);
    await waitFor(() => expect(result.current.outcome).toBe('downloaded'));
  });
});
