import type { LocaleCode, LocalizedString } from '@/types/i18n';

/** Provenance for a locale's text, corresponding to main design §11.1. */
export interface LocaleProvenance {
  /** Machine-readable category, language-agnostic: authoritative validated translation / public-domain original / site-curated translation. */
  kind: 'authoritative' | 'public-domain' | 'site-translation';
  /** Human-readable source description (e.g. translation origin / release statement / "site translation"). */
  source: string;
}

/**
 * Scale response time window, following the authoritative original instructions
 * (e.g. PHQ-9 "over the last 2 weeks", Zung "during the past several days");
 * `none` = trait scale (e.g. PSWQ), no time window.
 */
export type TimeWindowKey =
  | 'twoWeeks'
  | 'oneWeek'
  | 'severalDays'
  | 'oneMonth'
  | 'fourWeeks'
  | 'threeMonths'
  | 'sixMonths'
  | 'oneYear'
  | 'none';

export interface Item {
  id: string;
  text: LocalizedString;
  /**
   * Response options. Omitting label means the value has no text anchor
   * (e.g. R-GPTS 0–4 numeric scale with anchors only at the two ends);
   * the UI must render such options as their numeric value and must not invent labels.
   */
  options: { label?: LocalizedString; value: number }[];
  reverse?: boolean;
  subscale?: string;
}

/**
 * Global index spec (e.g. SCL-90 GSI / PSDI / PST): composite metrics derived from all items,
 * beyond what "sum × multiplier" can express.
 * The domain cannot be inferred by scoreRange (e.g. PST is a count, not a sum),
 * so domainMin/domainMax must be declared explicitly.
 */
export interface IndexSpec {
  /** Dimension identifier (matches keys in interpretation / norms), e.g. 'gsi' / 'psdi' / 'pst'. */
  id: string;
  name: LocalizedString;
  /**
   * - 'mean-all': mean of all items (GSI = sum_all / n)
   * - 'positive-count': count of positive items (PST = #{value >= positiveThreshold})
   * - 'positive-mean': mean of positive items (PSDI = sum{value>=thr} / #{value>=thr}; 0 when no positives)
   * - 'verdict': cross-part AND binary screen (MDQ three-part positive screen), positive=1 / negative=0, domain [0,1]
   */
  kind: 'mean-all' | 'positive-count' | 'positive-mean' | 'verdict';
  /**
   * Items that participate in the calculation (typically all items).
   * For 'verdict' kind, this only declares which items the index concerns;
   * the actual logic runs through conditions.
   */
  itemIds: string[];
  /** Used by 'positive-*': values >= this threshold are counted as positive (typically 2 on a 1–5 scale). */
  positiveThreshold?: number;
  /**
   * For 'verdict' kind only: cross-part AND conditions (e.g. MDQ standard three-part positive screen).
   * Each condition = sum of effective values for that group of itemIds >= min;
   * all conditions satisfied → positive (1), otherwise negative (0).
   */
  conditions?: { itemIds: string[]; min: number }[];
  /** Minimum reachable value for this index (explicitly declared; used for validation and axis range). */
  domainMin: number;
  /** Maximum reachable value for this index (explicitly declared). */
  domainMax: number;
}

export interface ScoringSpec {
  // multiplier defaults to 1 (backwards-compatible); DASS-21 subscales use multiplier: 2 to align with published cutoffs.
  // aggregate defaults to 'sum'; 'mean' = sum/count (SCL-90 factor score), mutually exclusive with multiplier (enforced by data validation).
  subscales: {
    id: string;
    name: LocalizedString;
    itemIds: string[];
    multiplier?: number;
    aggregate?: 'sum' | 'mean';
  }[];
  total: { itemIds: string[]; multiplier?: number };
  /** Global indices (optional): composite metrics derived from all items, e.g. SCL-90 GSI / PSDI / PST. */
  indices?: IndexSpec[];
}

export interface Band {
  min: number;
  max: number;
  severity: string;
  label: LocalizedString;
  description: LocalizedString;
}

export type InterpretationSpec = Record<string, Band[]>;

/** Norm reference group: quartiles (p25 / p50 / p75) for a reference population, used for norm comparison on the result page. */
export interface NormGroup {
  /** Machine identifier (unique within dimension), e.g. 'non-clinical' / 'social-anxiety' / 'gad'. */
  id: string;
  /** Population name (e.g. "general population", "social anxiety"). */
  label: LocalizedString;
  /** 25th percentile score for this population. */
  p25: number;
  /** Median (50th percentile) score for this population. */
  p50: number;
  /** 75th percentile score for this population. */
  p75: number;
  /** Data source for this norm (human-readable citation, corresponds to catalog.yaml validation_evidence). */
  citation: string;
}

/** Norm spec for a score dimension: reference groups and an optional minimum important difference (MID). */
export interface NormSpec {
  /** Reference groups, declared in ascending p50 order (enforced by data validation). */
  groups: NormGroup[];
  /** Minimum important difference (score points): |Δ| >= mid is required for a clinically meaningful change across administrations. */
  mid?: number;
}

/** Norm specs keyed by the same dimension keys as InterpretationSpec (subscale id or "total"). */
export type NormsSpec = Record<string, NormSpec>;

export interface Questionnaire {
  id: string;
  name: LocalizedString;
  abbr: string;
  version: string;
  categories: string[];
  description: LocalizedString;
  instructions: LocalizedString;
  /** Response time window (declared with scale data, consistent with the authoritative original instructions). */
  timeWindow: TimeWindowKey;
  citation: string;
  license: string;
  /** Provenance for each locale's text. Keys must cover every locale in availableLocales (enforced by data validation). */
  localeSources: Record<LocaleCode, LocaleProvenance>;
  availableLocales: LocaleCode[];
  items: Item[];
  scoring: ScoringSpec;
  interpretation: InterpretationSpec;
  /**
   * Scoring direction (optional; default = clinical/negative: higher scores warrant more attention).
   * `'higher-is-better'` = positive-direction scale (higher = healthier, e.g. WHO-5): the colour ramp
   * on the result and history pages is reversed so high scores map to the green end,
   * rather than following Band array order — see sevPos in severity.ts.
   */
  polarity?: 'higher-is-better';
  /**
   * Norm comparison spec (optional). Dimensions with norms declared are displayed on the result page
   * with a gradient band + norm reference strip (NormGradientScale); the Band[] in interpretation
   * is still retained for history chips, trend chart background colours, and severity escalation.
   */
  norms?: NormsSpec;
  /** User-facing scale note (bilingual), shown in the info detail "information" row. */
  note?: LocalizedString;
}
