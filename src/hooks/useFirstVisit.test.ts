import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFirstVisit } from '@/hooks/useFirstVisit';

const KEY = 'pg-test-seen';

// happy-dom's localStorage is a Proxy; vi.spyOn mocks on its methods cannot be reliably restored
// (they leak into subsequent tests). Error scenarios use vi.stubGlobal to replace localStorage entirely,
// then unstub for a reliable restore.
beforeEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('useFirstVisit', () => {
  it('shouldShow=true when no flag is set', () => {
    const { result } = renderHook(() => useFirstVisit(KEY, '1'));
    expect(result.current[0]).toBe(true);
  });

  it('shouldShow=false when the flag matches the current version', () => {
    localStorage.setItem(KEY, '1');
    const { result } = renderHook(() => useFirstVisit(KEY, '1'));
    expect(result.current[0]).toBe(false);
  });

  it('shouldShow=true when the flag is an older version (re-shows after a version bump)', () => {
    localStorage.setItem(KEY, '1');
    const { result } = renderHook(() => useFirstVisit(KEY, '2'));
    expect(result.current[0]).toBe(true);
  });

  it('shouldShow=false after dismiss(), and the current version is written to storage', () => {
    const { result } = renderHook(() => useFirstVisit(KEY, '3'));
    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem(KEY)).toBe('3');
  });

  it('does not crash when localStorage.getItem throws; treats it as "do not show" (avoids repeated prompts in broken environments)', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {},
      removeItem: () => {},
      clear: () => {},
    });
    const { result } = renderHook(() => useFirstVisit(KEY, '1'));
    expect(result.current[0]).toBe(false);
  });

  it('does not crash when localStorage.setItem throws; in-memory state is still marked as dismissed after dismiss()', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {},
      clear: () => {},
    });
    const { result } = renderHook(() => useFirstVisit(KEY, '1'));
    expect(result.current[0]).toBe(true);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
  });
});
