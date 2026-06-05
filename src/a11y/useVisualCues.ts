import { createDataAttrPreference } from '@/a11y/preference';

/** Structural cues: when 'on', charts overlay non-color visual markers (outer ring, checkmark, text labels). */
export type VisualCues = 'off' | 'on';

export const VISUAL_CUES_KEY = 'pg.cues';

/**
 * Structural cues toggle. When 'on', <html data-cues="on"> activates the [data-cues="on"] rules
 * in new-modules.css: BandScale result segment outer ring + checkmark, TrendChart MID text label.
 * Marker DOM nodes are always rendered; visibility is controlled by CSS — components need not
 * know about the toggle state.
 * Flash-of-incorrect-theme prevention on first paint is handled by the inline script in index.html
 * (same script as the light/dark theme).
 */
export const useVisualCues = createDataAttrPreference<VisualCues>({
  storageKey: VISUAL_CUES_KEY,
  datasetKey: 'cues',
  values: ['off', 'on'],
  fallback: 'off',
});
