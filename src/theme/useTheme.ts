import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'pg.theme';

function readStored(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Resolves the active theme (stored preference takes priority; falls back to the system theme). */
function resolveTheme(): Theme {
  return readStored() ?? systemTheme();
}

function apply(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

/**
 * Light/dark theme controller: writes `data-theme` to <html> and persists the selection to
 * localStorage; follows the OS theme when no manual selection has been made (and updates in
 * real time when the system theme changes).
 */
export function useTheme(): { theme: Theme; setTheme: (t: Theme) => void } {
  const [theme, setThemeState] = useState<Theme>(resolveTheme);

  useEffect(() => {
    apply(theme);
  }, [theme]);

  useEffect(() => {
    if (readStored()) return; // manual selection in place; stop following the system theme
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (!readStored()) setThemeState(systemTheme());
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setTheme = useCallback((t: Theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, t);
    } catch {
      /* ignore persistence failures (private mode, etc.) */
    }
    setThemeState(t);
  }, []);

  return { theme, setTheme };
}
