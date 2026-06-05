import { createDataAttrPreference } from '@/a11y/preference';

/** Color vision assist palette: 'standard' uses the default severity scale; 'assist' uses a blue–orange CVD-safe scale. */
export type ColorVision = 'standard' | 'assist';

export const COLOR_VISION_KEY = 'pg.cvd';

/**
 * Color vision assist palette toggle. When set to 'assist', <html data-cvd="assist"> enables
 * the blue–orange override scale in tokens.css (strictly monotone in greyscale, distinguishable
 * under red-green / blue-yellow / total color blindness; guarded by src/design/sevMonotonic.test.ts).
 * Flash-of-incorrect-theme prevention on first paint is handled by the inline script in index.html
 * (same script as the light/dark theme).
 */
export const useColorVision = createDataAttrPreference<ColorVision>({
  storageKey: COLOR_VISION_KEY,
  datasetKey: 'cvd',
  values: ['standard', 'assist'],
  fallback: 'standard',
});
