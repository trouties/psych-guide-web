import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryBackupMetaStore } from '@/backup/in-memory-backup-meta-store';
import AiAnalysisCard from '@/components/AiAnalysisCard';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import i18n from '@/i18n';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';
import type { ResultRecord } from '@/types/result';

vi.mock('@/ai-export/share-document', () => ({
  canShareFile: vi.fn(() => true),
  shareOrDownloadDocument: vi.fn().mockResolvedValue('shared'),
}));

import { canShareFile, shareOrDownloadDocument } from '@/ai-export/share-document';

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
  localStorage.clear();
  history = new InMemoryHistoryStore();
  vi.mocked(canShareFile).mockReturnValue(true);
  vi.mocked(shareOrDownloadDocument).mockResolvedValue('shared');
});
afterEach(() => localStorage.clear());

function renderCard() {
  return render(
    <StorageProvider
      store={history}
      draftStore={new InMemoryDraftStore()}
      backupMetaStore={new InMemoryBackupMetaStore()}
    >
      <AiAnalysisCard />
    </StorageProvider>,
  );
}

describe('AiAnalysisCard', () => {
  it('no history → button disabled + empty-state hint', () => {
    renderCard();
    expect(screen.getByRole('button', { name: i18n.t('data.ai.share') })).toBeDisabled();
    expect(screen.getByText(i18n.t('data.ai.emptyHint'))).not.toBeNull();
  });

  it('has history + not yet consented → click shows consent dialog, no immediate share', async () => {
    const user = userEvent.setup();
    await history.save(rec('a'));
    renderCard();
    const btn = screen.getByRole('button', { name: i18n.t('data.ai.share') });
    await waitFor(() => expect(btn).not.toBeDisabled());
    await user.click(btn);
    expect(screen.getByText(i18n.t('data.ai.consentTitle'))).not.toBeNull();
    expect(shareOrDownloadDocument).not.toHaveBeenCalled();
  });

  it('after confirming → consent is remembered and share is triggered', async () => {
    const user = userEvent.setup();
    await history.save(rec('a'));
    renderCard();
    const btn = screen.getByRole('button', { name: i18n.t('data.ai.share') });
    await waitFor(() => expect(btn).not.toBeDisabled());
    await user.click(btn);
    await user.click(screen.getByRole('button', { name: i18n.t('data.ai.consentConfirm') }));
    expect(localStorage.getItem('pg-ai-consent')).toBe('1');
    await waitFor(() => expect(shareOrDownloadDocument).toHaveBeenCalledTimes(1));
  });

  it('share not supported → button shows download label', async () => {
    vi.mocked(canShareFile).mockReturnValue(false);
    await history.save(rec('a'));
    renderCard();
    expect(screen.getByRole('button', { name: i18n.t('data.ai.download') })).not.toBeNull();
  });
});
