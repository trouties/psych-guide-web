import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import { StorageProvider } from '@/storage/StorageProvider';
import type { Questionnaire } from '@/types/questionnaire';
import { useAnswerState } from './useAnswerState';

const q = {
  id: 't',
  version: 1,
  items: [
    { id: 'q1', text: { 'zh-CN': '', en: '' }, options: [{ value: 0 }, { value: 1 }] },
    { id: 'q2', text: { 'zh-CN': '', en: '' }, options: [{ value: 0 }, { value: 1 }] },
  ],
} as unknown as Questionnaire;

function wrapper({ children }: { children: ReactNode }) {
  return <StorageProvider draftStore={new InMemoryDraftStore()}>{children}</StorageProvider>;
}

describe('useAnswerState', () => {
  it('auto-advances to the next item on first answer; allAnswered is true once all items are answered', async () => {
    const { result } = renderHook(() => useAnswerState(q), { wrapper });
    await waitFor(() => expect(result.current.index).toBe(0));

    act(() => result.current.choose(1));
    await waitFor(() => expect(result.current.index).toBe(1));
    expect(result.current.allAnswered).toBe(false);

    act(() => result.current.choose(1));
    await waitFor(() => expect(result.current.allAnswered).toBe(true));
  });
});
