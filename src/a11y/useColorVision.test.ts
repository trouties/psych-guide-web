import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLOR_VISION_KEY, useColorVision } from '@/a11y/useColorVision';

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.cvd;
});

describe('useColorVision (color vision assist palette toggle)', () => {
  it('defaults to standard and writes data-cvd to <html>', () => {
    const { result } = renderHook(() => useColorVision());
    expect(result.current.value).toBe('standard');
    expect(document.documentElement.dataset.cvd).toBe('standard');
  });

  it('setValue persists to localStorage and updates data-cvd', () => {
    const { result } = renderHook(() => useColorVision());
    act(() => result.current.setValue('assist'));
    expect(result.current.value).toBe('assist');
    expect(localStorage.getItem(COLOR_VISION_KEY)).toBe('assist');
    expect(document.documentElement.dataset.cvd).toBe('assist');
  });

  it('restores a stored selection on mount (consistent with the flash-prevention script)', () => {
    localStorage.setItem(COLOR_VISION_KEY, 'assist');
    const { result } = renderHook(() => useColorVision());
    expect(result.current.value).toBe('assist');
    expect(document.documentElement.dataset.cvd).toBe('assist');
  });

  it('falls back to the default standard when an invalid value is stored in localStorage', () => {
    localStorage.setItem(COLOR_VISION_KEY, 'bogus');
    const { result } = renderHook(() => useColorVision());
    expect(result.current.value).toBe('standard');
  });
});
