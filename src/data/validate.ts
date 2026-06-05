import type { LocalizedString } from '@/types/i18n';
import type { Band, Item, NormSpec, Questionnaire } from '@/types/questionnaire';

/** Reachable score range [min, max] for a set of items (accounting for multiplier). */
function scoreRange(items: Item[], multiplier: number): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const item of items) {
    const values = item.options.map((o) => o.value);
    min += Math.min(...values);
    max += Math.max(...values);
  }
  return { min: min * multiplier, max: max * multiplier };
}

/**
 * Validates the Band[] for a score dimension:
 * - Continuously covers [domainMin, domainMax] without overlap;
 * - Declared in ascending order; severity is unique within the dimension —
 *   both are data invariants required by position-driven colour ramps / severity escalation
 *   (sevScale / sevIndexOfBand, see src/design/severity.ts).
 * continuous=true (mean/PSDI and other continuous dimensions): adjacent segments must be
 * contiguous (cur.min === prev.max); default (integer dimensions): cur.min === prev.max + 1.
 */
function checkBands(
  key: string,
  bands: Band[],
  domainMin: number,
  domainMax: number,
  continuous = false,
): string[] {
  const problems: string[] = [];
  const sorted = [...bands].sort((a, b) => a.min - b.min);
  if (sorted.length === 0) {
    return [`interpretation["${key}"]: no bands`];
  }

  // Declaration order must be ascending: BandScale/sevScale compute colour position by array index,
  // so out-of-order bands would misalign colours with severity levels.
  for (let i = 1; i < bands.length; i++) {
    const prev = bands[i - 1];
    const cur = bands[i];
    if (prev && cur && cur.min < prev.min) {
      problems.push(
        `interpretation["${key}"]: bands not declared in ascending min order (colour ramp is position-based)`,
      );
      break;
    }
  }

  // severity must be unique within the dimension: sevIndexOfBand looks up position by severity,
  // so duplicates would resolve to the wrong segment.
  const seen = new Set<string>();
  for (const b of bands) {
    if (seen.has(b.severity)) {
      problems.push(
        `interpretation["${key}"]: severity "${b.severity}" is duplicated (must be unique within the dimension)`,
      );
    }
    seen.add(b.severity);
  }
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (first && first.min > domainMin) {
    problems.push(
      `interpretation["${key}"]: lower bound ${domainMin} not covered (lowest band starts at ${first.min})`,
    );
  }
  if (last && last.max < domainMax) {
    problems.push(
      `interpretation["${key}"]: upper bound ${domainMax} not covered (highest band ends at ${last.max})`,
    );
  }
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (!prev || !cur) continue;
    if (continuous) {
      // Continuous dimension: adjacent segments must be contiguous (cur.min === prev.max),
      // giving unambiguous half-open intervals [min, max).
      if (cur.min < prev.max) {
        problems.push(`interpretation["${key}"]: band overlap at ${cur.min}`);
      } else if (cur.min > prev.max) {
        problems.push(`interpretation["${key}"]: band gap at ${prev.max}..${cur.min}`);
      }
    } else if (cur.min <= prev.max) {
      problems.push(`interpretation["${key}"]: band overlap at ${cur.min}`);
    } else if (cur.min > prev.max + 1) {
      problems.push(`interpretation["${key}"]: band gap at ${prev.max}..${cur.min}`);
    }
  }
  return problems;
}

/**
 * Validates the NormSpec for a score dimension:
 * - Groups are non-empty and group ids are unique within the dimension;
 * - Each group satisfies p25 < p50 < p75 (strictly ascending) and all values fall within [domainMin, domainMax];
 * - Groups are declared in ascending order by median (p50) — the result page renders reference bands in declaration order;
 * - mid (minimum important difference), if declared, must be positive.
 */
function checkNorms(key: string, spec: NormSpec, domainMin: number, domainMax: number): string[] {
  const problems: string[] = [];
  if (spec.groups.length === 0) {
    return [`norms["${key}"]: no reference groups (groups is empty)`];
  }

  const seen = new Set<string>();
  for (const g of spec.groups) {
    if (seen.has(g.id)) {
      problems.push(
        `norms["${key}"]: group id "${g.id}" is duplicated (must be unique within the dimension)`,
      );
    }
    seen.add(g.id);

    if (!(g.p25 < g.p50 && g.p50 < g.p75)) {
      problems.push(
        `norms["${key}"].${g.id}: percentiles must be strictly ascending (p25 < p50 < p75)`,
      );
    }
    for (const [name, v] of [
      ['p25', g.p25],
      ['p50', g.p50],
      ['p75', g.p75],
    ] as const) {
      if (v < domainMin || v > domainMax) {
        problems.push(
          `norms["${key}"].${g.id}.${name}: ${v} is outside the domain [${domainMin}, ${domainMax}]`,
        );
      }
    }
  }

  for (let i = 1; i < spec.groups.length; i++) {
    const prev = spec.groups[i - 1];
    const cur = spec.groups[i];
    if (prev && cur && cur.p50 < prev.p50) {
      problems.push(`norms["${key}"]: reference groups not declared in ascending p50 order`);
      break;
    }
  }

  if (spec.mid !== undefined && spec.mid <= 0) {
    problems.push(
      `norms["${key}"]: mid (minimum important difference) must be positive, got ${spec.mid}`,
    );
  }
  return problems;
}

/** Validates a questionnaire; returns a list of problems (empty = valid). Pure function, reused by tests and registry assertions. */
export function validateQuestionnaire(q: Questionnaire): string[] {
  const problems: string[] = [];
  const itemIds = new Set(q.items.map((i) => i.id));

  // 1. itemIds reference items that actually exist
  const refSets: { label: string; ids: string[] }[] = [
    { label: 'scoring.total.itemIds', ids: q.scoring.total.itemIds },
    ...q.scoring.subscales.map((s) => ({ label: `subscale[${s.id}].itemIds`, ids: s.itemIds })),
    ...(q.scoring.indices ?? []).map((idx) => ({
      label: `index[${idx.id}].itemIds`,
      ids: [...idx.itemIds, ...(idx.conditions ?? []).flatMap((c) => c.itemIds)],
    })),
  ];
  for (const { label, ids } of refSets) {
    for (const id of ids) {
      if (!itemIds.has(id)) problems.push(`${label}: references non-existent item "${id}"`);
    }
  }
  for (const item of q.items) {
    if (item.subscale && !q.scoring.subscales.some((s) => s.id === item.subscale)) {
      problems.push(
        `item "${item.id}": subscale "${item.subscale}" not found in scoring.subscales`,
      );
    }
  }

  // 2. Bands continuously cover the domain without overlap for each scoreKey. Resolve each dimension's reachable range and continuity flag first.
  const byId = new Map(q.items.map((i) => [i.id, i]));
  const itemsOf = (ids: string[]): Item[] =>
    ids.map((id) => byId.get(id)).filter((x): x is Item => x !== undefined);

  const dims: { key: string; domainMin: number; domainMax: number; continuous: boolean }[] = [];
  if (q.scoring.total.itemIds.length > 0) {
    const { min, max } = scoreRange(
      itemsOf(q.scoring.total.itemIds),
      q.scoring.total.multiplier ?? 1,
    );
    dims.push({ key: 'total', domainMin: min, domainMax: max, continuous: false });
  }
  for (const s of q.scoring.subscales) {
    if (s.aggregate === 'mean' && s.multiplier !== undefined) {
      problems.push(`subscale[${s.id}]: aggregate:'mean' cannot be combined with multiplier`);
    }
    const items = itemsOf(s.itemIds);
    if (s.aggregate === 'mean') {
      // Mean dimension: domain = [sum of item mins, sum of item maxes] / count (e.g. 1–5 per item → [1, 5]), continuous.
      const { min, max } = scoreRange(items, 1);
      const n = items.length || 1;
      dims.push({ key: s.id, domainMin: min / n, domainMax: max / n, continuous: true });
    } else {
      const { min, max } = scoreRange(items, s.multiplier ?? 1);
      dims.push({ key: s.id, domainMin: min, domainMax: max, continuous: false });
    }
  }
  for (const idx of q.scoring.indices ?? []) {
    // Index dimension domain cannot be inferred from item min/max (e.g. PST is a count);
    // must use the explicitly declared domain.
    // Continuous dimension allowlist: mean-type only (mean-all / positive-mean);
    // count (positive-count) and binary verdict are integer dimensions.
    dims.push({
      key: idx.id,
      domainMin: idx.domainMin,
      domainMax: idx.domainMax,
      continuous: idx.kind === 'mean-all' || idx.kind === 'positive-mean',
    });
  }

  for (const dim of dims) {
    const bands = q.interpretation[dim.key];
    if (!bands) {
      problems.push(`interpretation missing score dimension "${dim.key}"`);
      continue;
    }
    problems.push(...checkBands(dim.key, bands, dim.domainMin, dim.domainMax, dim.continuous));
  }

  // 2b. norms (optional): referenced dimensions must exist, group data must be valid
  if (q.norms) {
    const dimByKey = new Map(dims.map((d) => [d.key, d]));
    for (const [key, spec] of Object.entries(q.norms)) {
      const dim = dimByKey.get(key);
      if (!dim) {
        problems.push(`norms references non-existent score dimension "${key}"`);
        continue;
      }
      problems.push(...checkNorms(key, spec, dim.domainMin, dim.domainMax));
    }
  }

  // 3. reverse-scored items have sufficient options for symmetric folding
  for (const item of q.items) {
    if (item.reverse) {
      const values = item.options.map((o) => o.value);
      if (values.length < 2) {
        problems.push(`item "${item.id}": reverse item has too few options to fold`);
      }
    }
  }

  // 4. every LocalizedString has text for each language in availableLocales
  const localized: { label: string; value: LocalizedString }[] = [
    { label: 'name', value: q.name },
    { label: 'description', value: q.description },
    { label: 'instructions', value: q.instructions },
    ...q.items.flatMap((i) => [
      { label: `item[${i.id}].text`, value: i.text },
      // Options without a text label (e.g. R-GPTS numeric scale) are skipped for LocalizedString completeness checks.
      ...i.options.flatMap((o, oi) =>
        o.label ? [{ label: `item[${i.id}].option[${oi}].label`, value: o.label }] : [],
      ),
    ]),
    ...q.scoring.subscales.map((s) => ({ label: `subscale[${s.id}].name`, value: s.name })),
    ...(q.scoring.indices ?? []).map((idx) => ({
      label: `index[${idx.id}].name`,
      value: idx.name,
    })),
    ...Object.entries(q.interpretation).flatMap(([k, bands]) =>
      bands.flatMap((b, bi) => [
        { label: `interpretation[${k}][${bi}].label`, value: b.label },
        { label: `interpretation[${k}][${bi}].description`, value: b.description },
      ]),
    ),
    ...Object.entries(q.norms ?? {}).flatMap(([k, spec]) =>
      spec.groups.map((g) => ({ label: `norms[${k}].${g.id}.label`, value: g.label })),
    ),
  ];
  for (const locale of q.availableLocales) {
    for (const { label, value } of localized) {
      if (!value[locale] || value[locale]?.trim() === '') {
        problems.push(`${label}: missing text for locale "${locale}"`);
      }
    }
    // 5. localeSources must cover every locale
    if (!q.localeSources[locale]) {
      problems.push(`localeSources: missing source attribution for locale "${locale}"`);
    }
  }

  return problems;
}
