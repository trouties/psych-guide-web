import { useCallback, useEffect, useState } from 'react';

/**
 * Generic "persisted preference → <html> data attribute" hook factory (shared by accessibility toggles):
 * reads localStorage (falling back to default for invalid values), writes the current value to
 * documentElement.dataset, and persists the selection. Isomorphic to useTheme but without a
 * system media query to follow (browsers do not expose color-vision preferences).
 *
 * Components do not consume these hooks directly — visual switching is handled entirely by
 * CSS [data-*] selectors (same architecture as the light/dark theme); hooks are only used by
 * the toggle UI (A11yMenu).
 */
export function createDataAttrPreference<T extends string>(opts: {
  /** localStorage key, e.g. 'pg.cvd'. */
  storageKey: string;
  /** documentElement.dataset key (camelCase), e.g. 'cvd' → attribute data-cvd. */
  datasetKey: string;
  /** Set of valid values; invalid values in localStorage are ignored. */
  values: readonly T[];
  /** Default value when nothing is stored or the stored value is invalid. */
  fallback: T;
}): () => { value: T; setValue: (v: T) => void } {
  const { storageKey, datasetKey, values, fallback } = opts;

  function readStored(): T | null {
    try {
      const v = localStorage.getItem(storageKey);
      return values.includes(v as T) ? (v as T) : null;
    } catch {
      return null;
    }
  }

  function apply(value: T): void {
    document.documentElement.dataset[datasetKey] = value;
  }

  return function usePreference() {
    const [value, setValueState] = useState<T>(() => readStored() ?? fallback);

    useEffect(() => {
      apply(value);
    }, [value]);

    const setValue = useCallback((v: T) => {
      try {
        localStorage.setItem(storageKey, v);
      } catch {
        /* ignore persistence failures (private mode, etc.) */
      }
      setValueState(v);
    }, []);

    return { value, setValue };
  };
}
