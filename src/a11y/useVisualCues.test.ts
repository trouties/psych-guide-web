import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useVisualCues, VISUAL_CUES_KEY } from '@/a11y/useVisualCues';

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.cues;
});

describe('useVisualCues (structural cues toggle)', () => {
  it('defaults to off and writes data-cues to <html>', () => {
    const { result } = renderHook(() => useVisualCues());
    expect(result.current.value).toBe('off');
    expect(document.documentElement.dataset.cues).toBe('off');
  });

  it('setValue persists to localStorage and updates data-cues', () => {
    const { result } = renderHook(() => useVisualCues());
    act(() => result.current.setValue('on'));
    expect(result.current.value).toBe('on');
    expect(localStorage.getItem(VISUAL_CUES_KEY)).toBe('on');
    expect(document.documentElement.dataset.cues).toBe('on');
  });

  it('restores a stored selection on mount (consistent with the flash-prevention script)', () => {
    localStorage.setItem(VISUAL_CUES_KEY, 'on');
    const { result } = renderHook(() => useVisualCues());
    expect(result.current.value).toBe('on');
    expect(document.documentElement.dataset.cues).toBe('on');
  });

  it('falls back to the default off when an invalid value is stored in localStorage', () => {
    localStorage.setItem(VISUAL_CUES_KEY, 'bogus');
    const { result } = renderHook(() => useVisualCues());
    expect(result.current.value).toBe('off');
  });
});
