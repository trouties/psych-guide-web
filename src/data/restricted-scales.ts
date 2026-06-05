// Scales not included due to copyright restrictions, but which users may actively search for.
// When a keyword matches, the scale library shows a calm copyright notice (instead of a generic empty state).
// Copy is stored in the locale under `library.restricted.<id>.{title,text}`;
// only the id and trigger keywords are registered here. To add a restricted scale: append an entry to the array + add two locale strings.
/** Restricted scale id; must correspond one-to-one with the locale copy key `library.restricted.<id>`. */
export type RestrictedScaleId = 'hads' | 'spin' | 'dess' | 'odq';

export interface RestrictedScale {
  id: RestrictedScaleId;
  /** Keywords that trigger the notice, all lowercase; matching is 'search query contains keyword', case-insensitive. */
  keywords: string[];
}

export const RESTRICTED_SCALES: RestrictedScale[] = [
  {
    id: 'hads',
    keywords: [
      'hads',
      'hospital anxiety and depression',
      '医院焦虑与抑郁',
      '医院焦虑抑郁',
      '焦虑抑郁量表',
      'zigmond',
      'snaith',
    ],
  },
  {
    id: 'spin',
    // Only SPIN-specific terms; 'connor' / 'davidson' are excluded — they are also authors of CD-RISC and would cause false matches.
    keywords: ['spin', 'mini-spin', 'social phobia', '社交恐惧'],
  },
  {
    id: 'dess',
    // Only DESS-specific terms; 'rosenbaum' / 'fava' are excluded — they are authors of multiple scales and would cause false matches.
    keywords: [
      'dess',
      'discontinuation-emergent',
      'discontinuation emergent',
      'discontinuation syndrome',
      '停药症状',
      '停药相关',
      '戒断症状',
    ],
  },
  {
    id: 'odq',
    // Only ODQ-specific terms; 'goodwin' / 'price' are excluded — they are common surnames and would cause false matches.
    keywords: [
      'odq',
      'oxford depression',
      'oquesa',
      'emotional side-effects of antidepressants',
      '牛津抑郁',
      '情感钝化',
    ],
  },
];

/** Returns the id of the first restricted scale matched by the search query; returns null if no match (or empty string). */
export function matchRestrictedScale(query: string): RestrictedScaleId | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const hit = RESTRICTED_SCALES.find((scale) => scale.keywords.some((k) => q.includes(k)));
  return hit ? hit.id : null;
}
