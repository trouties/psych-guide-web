import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ensurePersistenceRequested } from '@/backup/persistence';
import { toPersistedScore } from '@/scoring/persist';
import { score } from '@/scoring/score';
import { useBackupMetaStore, useDraftStore, useHistoryStore } from '@/storage/StorageProvider';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

/**
 * Automatically saves the current session to history on reaching the result page (local-first,
 * no user action needed), and deletes the corresponding draft.
 * Uses the location.state.saved flag to prevent duplicate entries on page refresh.
 * Runs only once on the first mount.
 */
export function useAutoSaveResult(
  questionnaire: Questionnaire | undefined,
  answers: Record<string, number> | undefined,
  alreadySaved: boolean,
): void {
  const store = useHistoryStore();
  const draftStore = useDraftStore();
  const backupMetaStore = useBackupMetaStore();
  const navigate = useNavigate();
  const location = useLocation();
  const savedRef = useRef(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally runs only on first mount
  useEffect(() => {
    if (!questionnaire || !answers || savedRef.current || alreadySaved) return;
    savedRef.current = true;
    const result = score(questionnaire, answers);
    const { scores, interpretation } = toPersistedScore(questionnaire, result);
    const record: ResultRecord = {
      id: `${questionnaire.id}-${new Date().toISOString()}`,
      instrumentId: questionnaire.id,
      instrumentVersion: questionnaire.version,
      completedAt: new Date().toISOString(),
      answers,
      scores,
      interpretation,
    };
    void store.save(record);
    void draftStore.delete(questionnaire.id);
    // Request persistent storage on first history write (once only; silently degrades if unsupported or denied).
    void ensurePersistenceRequested(backupMetaStore);
    navigate(location.pathname, {
      replace: true,
      state: { ...(location.state as Record<string, unknown> | null), saved: true },
    });
  }, []);
}
