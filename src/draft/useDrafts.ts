import { useEffect, useState } from 'react';
import { getQuestionnaire } from '@/data/registry';
import { isDraftValid } from '@/draft/draft';
import { useDraftStore } from '@/storage/StorageProvider';

/**
 * Returns the set of instrument ids that currently have a valid draft (version matches and not expired).
 * Library cards use this to display the "in progress" badge. Loaded once on mount.
 */
export function useDrafts(): Set<string> {
  const draftStore = useDraftStore();
  const [ids, setIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let cancelled = false;
    void draftStore.list().then((drafts) => {
      if (cancelled) return;
      const now = Date.now();
      const valid = new Set<string>();
      for (const d of drafts) {
        const q = getQuestionnaire(d.instrumentId);
        if (q && isDraftValid(d, q.version, now)) valid.add(d.instrumentId);
      }
      setIds(valid);
    });
    return () => {
      cancelled = true;
    };
  }, [draftStore]);

  return ids;
}
