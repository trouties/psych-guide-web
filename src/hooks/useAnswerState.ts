import { useEffect, useRef, useState } from 'react';
import { firstUnansweredIndex, isDraftValid } from '@/draft/draft';
import { useDraftStore } from '@/storage/StorageProvider';
import type { Item, Questionnaire } from '@/types/questionnaire';

export interface AnswerState {
  index: number;
  answers: Record<string, number>;
  item: Item | undefined;
  answeredCount: number;
  allAnswered: boolean;
  remaining: number;
  isLast: boolean;
  goTo: (next: number) => void;
  choose: (value: number) => void;
}

/**
 * Answer page state machine: manages the current question index, answers, draft restore / silent
 * persistence, and "auto-advance on first answer".
 * Returns a safe empty state when questionnaire is undefined (for unconditional hook calls before
 * the page guard, following hooks rules).
 */
export function useAnswerState(questionnaire: Questionnaire | undefined): AnswerState {
  const draftStore = useDraftStore();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  // Do not write to storage until hydration completes, to avoid overwriting a real draft with empty answers.
  const [hydrated, setHydrated] = useState(false);
  // The startedAt timestamp: inherited from an existing draft, otherwise set on the first save.
  const startedAtRef = useRef<string | null>(null);
  // Timer handle for auto-advance after selection; cleared on manual navigation or unmount to prevent stale jumps.
  const advanceTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  // On mount: restore from draft (if version/TTL valid, load answers and jump to first unanswered item; otherwise silently delete).
  useEffect(() => {
    if (!questionnaire) return;
    let cancelled = false;
    void draftStore.get(questionnaire.id).then((d) => {
      if (cancelled) return;
      if (d && isDraftValid(d, questionnaire.version, Date.now())) {
        startedAtRef.current = d.startedAt;
        setAnswers(d.answers);
        setIndex(firstUnansweredIndex(questionnaire.items, d.answers));
      } else if (d) {
        void draftStore.delete(questionnaire.id);
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [questionnaire, draftStore]);

  // Silently persist on every answer change (only after hydration; skip if answers are empty).
  useEffect(() => {
    if (!hydrated || !questionnaire) return;
    if (Object.keys(answers).length === 0) return;
    const now = new Date().toISOString();
    if (!startedAtRef.current) startedAtRef.current = now;
    void draftStore.save({
      instrumentId: questionnaire.id,
      instrumentVersion: questionnaire.version,
      answers,
      startedAt: startedAtRef.current,
      lastSavedAt: now,
    });
  }, [answers, hydrated, questionnaire, draftStore]);

  const items = questionnaire?.items ?? [];
  const item = items[index];
  const answeredCount = items.filter((it) => answers[it.id] !== undefined).length;
  const allAnswered = items.length > 0 && answeredCount === items.length;
  const remaining = items.length - answeredCount;
  const isLast = index === items.length - 1;

  const goTo = (next: number) => {
    clearTimeout(advanceTimer.current);
    setIndex(next);
  };

  const choose = (value: number) => {
    if (!item) return;
    // Auto-advance to the next item after a short delay when answering a question for the first time
    // and it is not the last item; changing an already-answered item does not advance, and selecting
    // the last item neither advances nor submits.
    const wasUnanswered = answers[item.id] === undefined;
    setAnswers((prev) => ({ ...prev, [item.id]: value }));
    if (wasUnanswered && !isLast) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = window.setTimeout(
        () => setIndex((i) => Math.min(items.length - 1, i + 1)),
        150,
      );
    }
  };

  return { index, answers, item, answeredCount, allAnswered, remaining, isLast, goTo, choose };
}
