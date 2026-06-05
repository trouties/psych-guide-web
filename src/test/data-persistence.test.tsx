import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { InMemoryBackupMetaStore } from '@/backup/in-memory-backup-meta-store';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import DataPage from '@/pages/DataPage';
import HistoryPage from '@/pages/HistoryPage';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';
import type { ResultRecord } from '@/types/result';

vi.mock('@/search/pinyin', () => ({ loadPinyin: () => new Promise(() => {}) }));
vi.mock('@/backup/download', () => ({ downloadJson: vi.fn() }));

import { downloadJson } from '@/backup/download';

function record(id: string): ResultRecord {
  return {
    id,
    instrumentId: 'gad-7',
    instrumentVersion: '1.0',
    completedAt: `2026-06-02T10:0${id}:00.000Z`,
    answers: { gad1: 1 },
    scores: { subscaleScores: {}, totalScore: 1 },
    interpretation: { total: 'minimal' },
  };
}

async function seed(history: InMemoryHistoryStore, n: number) {
  for (let i = 0; i < n; i++) await history.save(record(String(i)));
}

let history: InMemoryHistoryStore;
let meta: InMemoryBackupMetaStore;

beforeEach(() => {
  vi.clearAllMocks();
  history = new InMemoryHistoryStore();
  meta = new InMemoryBackupMetaStore();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderAt(initial: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <App />,
        children: [
          { path: 'history', element: <HistoryPage /> },
          { path: 'data', element: <DataPage /> },
        ],
      },
    ],
    { initialEntries: [initial] },
  );
  return render(
    <StorageProvider store={history} draftStore={new InMemoryDraftStore()} backupMetaStore={meta}>
      <RouterProvider router={router} />
    </StorageProvider>,
  );
}

describe('data persistence guarantee', () => {
  it('unbacked records reach threshold → reminder banner appears on history page', async () => {
    await seed(history, 5);
    renderAt('/history');
    expect(await screen.findByText(/备份你的结果|Back up your results/)).toBeInTheDocument();
  });

  it('record count below threshold → reminder banner does not appear', async () => {
    await seed(history, 4);
    renderAt('/history');
    await screen.findByText(/历史回顾|History/);
    expect(screen.queryByText(/备份你的结果|Back up your results/)).toBeNull();
  });

  it('clicking "Export now" → triggers download, records the export, reminder disappears', async () => {
    const user = userEvent.setup();
    await seed(history, 5);
    renderAt('/history');
    await user.click(await screen.findByRole('button', { name: /立即导出|Export now/ }));
    await waitFor(() => {
      expect(downloadJson).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.queryByText(/备份你的结果|Back up your results/)).toBeNull();
    });
    expect((await meta.get()).recordCountAtLastExport).toBe(5);
  });

  it('clicking "Not now" → reminder disappears and snoozeUntil is written', async () => {
    const user = userEvent.setup();
    await seed(history, 5);
    renderAt('/history');
    await user.click(await screen.findByRole('button', { name: /暂不|Not now/ }));
    await waitFor(() => {
      expect(screen.queryByText(/备份你的结果|Back up your results/)).toBeNull();
    });
    expect((await meta.get()).snoozeUntil).not.toBeNull();
  });

  it('import does not update the backup time (import ≠ backup)', async () => {
    await seed(history, 2);
    await meta.recordExport(2, '2026-06-01T00:00:00.000Z');
    renderAt('/data');
    await screen.findByRole('heading', { name: /数据管理|Data/ });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(
      [JSON.stringify({ schemaVersion: 1, exportedAt: '', records: [record('9')] })],
      'b.json',
      { type: 'application/json' },
    );
    const user = userEvent.setup();
    await user.upload(input, file);
    await screen.findByText(/导入成功|Imported/);
    expect((await meta.get()).lastExportedAt).toBe('2026-06-01T00:00:00.000Z');
  });

  it('data status detail shows local persistence info (no navigator.storage → browser not supported)', async () => {
    const user = userEvent.setup();
    await seed(history, 1);
    renderAt('/data');
    // Persistence state is inside the badge detail: click the badge to reveal it.
    await user.click(await screen.findByRole('button', { name: /查看数据状态|View data status/ }));
    expect(screen.getByText(/浏览器不支持|Not supported by this browser/)).toBeInTheDocument();
  });
});
