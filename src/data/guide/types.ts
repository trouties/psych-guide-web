import type { LocalizedString } from '@/types/i18n';

/** Semantic icon type for the "who it suits" pill (optional). */
export type GuideFitMark = 'common' | 'person';

/** A reference to a scale within a domain, with contextual "who it suits" copy (static, unrelated to answers). */
export interface GuideScaleRef {
  /** Must be a scale id that exists in the registry with catalog status=live. */
  id: string;
  /** One-line "who it suits / differentiator" shown when options are listed neutrally side-by-side. */
  fit: LocalizedString;
  mark?: GuideFitMark;
}

/** Domain tree node: either a branch (children) or a leaf (scales), never both, never neither. */
export interface GuideNode {
  /** Unique, stable kebab id across the whole tree; used as the /guide/:nodeId route parameter. */
  id: string;
  /** Lucide icon name (kebab-case), mapped to a component by GuideDomainList. */
  icon: string;
  label: LocalizedString;
  /** One-line description shown below the navigation row title. */
  blurb: LocalizedString;
  /** Question displayed to the user when entering this branch to choose a child node (optional; falls back to i18n guide.questionFallback). */
  question?: LocalizedString;
  /** Branch: child domains (mutually exclusive with scales). */
  children?: GuideNode[];
  /** Leaf: scale references (mutually exclusive with children). */
  scales?: GuideScaleRef[];
}
