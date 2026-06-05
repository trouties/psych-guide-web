import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildAiDocument } from '@/ai-export/build-document';
import {
  canShareFile,
  type ShareOutcome,
  shareOrDownloadDocument,
} from '@/ai-export/share-document';
import { getQuestionnaire } from '@/data/registry';
import { useHistoryStore } from '@/storage/StorageProvider';
import { DEFAULT_LOCALE } from '@/types/i18n';

export function useAiAnalysis(): {
  hasHistory: boolean;
  canShare: boolean;
  outcome: ShareOutcome | null;
  shareForAnalysis: () => Promise<void>;
} {
  const historyStore = useHistoryStore();
  const { t, i18n } = useTranslation();
  const locale = i18n.language || DEFAULT_LOCALE;
  const [hasHistory, setHasHistory] = useState(false);
  const [outcome, setOutcome] = useState<ShareOutcome | null>(null);

  useEffect(() => {
    let alive = true;
    void historyStore.list().then((recs) => {
      if (alive) setHasHistory(recs.length > 0);
    });
    return () => {
      alive = false;
    };
  }, [historyStore]);

  const shareForAnalysis = useCallback(async () => {
    const records = await historyStore.list();
    const exportedAt = new Date().toISOString();
    // build-document only uses dynamic category.* keys; the defaultValue overload unlocks
    // arbitrary string keys (same pattern as QuestionnaireList etc.), narrowing the
    // strongly-typed t to (string) => string at the boundary.
    const text = buildAiDocument({
      records,
      getQuestionnaire,
      locale,
      exportedAt,
      t: (key: string) => t(key, { defaultValue: key }),
    });
    const filename = `psych-guide-ai-analysis-${exportedAt.slice(0, 10)}.md`;
    setOutcome(await shareOrDownloadDocument(text, filename, t('data.ai.title')));
  }, [historyStore, locale, t]);

  return { hasHistory, canShare: canShareFile(), outcome, shareForAnalysis };
}
