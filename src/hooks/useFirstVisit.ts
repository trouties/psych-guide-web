import { useCallback, useState } from 'react';

/**
 * Single entry point for "first visit" state: the only place that reads/writes a given
 * localStorage flag.
 *
 * Uses version comparison to decide whether to show: stored value === current `version` means
 * "already seen this version". Bumping `version` on major content changes re-shows the dialog
 * for all users; leaving it unchanged means it never re-shows.
 *
 * Private mode / localStorage unavailable: read failure is treated as "do not show" (to avoid
 * repeatedly prompting in broken environments); write failure is silently swallowed and the
 * in-memory state is still marked as seen (consistent with AiAnalysisCard's lenient fallback approach).
 *
 * @returns `[shouldShow, dismiss]`
 */
export function useFirstVisit(key: string, version: string): [boolean, () => void] {
  const [shouldShow, setShouldShow] = useState(() => {
    try {
      return localStorage.getItem(key) !== version;
    } catch {
      return false;
    }
  });

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(key, version);
    } catch {
      // Write failure (private mode / quota): in-memory state is still marked as seen; do not block the user.
    }
    setShouldShow(false);
  }, [key, version]);

  return [shouldShow, dismiss];
}
