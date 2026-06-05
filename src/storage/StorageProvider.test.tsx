import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InMemoryBackupMetaStore } from '@/backup/in-memory-backup-meta-store';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import {
  StorageProvider,
  useBackupMetaStore,
  useDraftStore,
  useHistoryStore,
} from '@/storage/StorageProvider';

function Probe() {
  const h = useHistoryStore();
  const d = useDraftStore();
  const b = useBackupMetaStore();
  return <span>{h && d && b ? 'all' : 'missing'}</span>;
}

describe('StorageProvider', () => {
  it('provides HistoryStore / DraftStore / BackupMetaStore simultaneously', () => {
    render(
      <StorageProvider
        store={new InMemoryHistoryStore()}
        draftStore={new InMemoryDraftStore()}
        backupMetaStore={new InMemoryBackupMetaStore()}
      >
        <Probe />
      </StorageProvider>,
    );
    expect(screen.getByText('all')).toBeInTheDocument();
  });

  it('useDraftStore throws when used outside Provider', () => {
    function Bare() {
      useDraftStore();
      return null;
    }
    expect(() => render(<Bare />)).toThrow(/StorageProvider/);
  });

  it('useBackupMetaStore throws when used outside Provider', () => {
    function Bare() {
      useBackupMetaStore();
      return null;
    }
    expect(() => render(<Bare />)).toThrow(/StorageProvider/);
  });
});
