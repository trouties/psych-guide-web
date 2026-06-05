import { docStrings, promptFor } from '@/ai-export/templates';
import { localize } from '@/i18n/localize';
import type { LocaleCode } from '@/types/i18n';
import type { Band, Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

export interface BuildAiDocumentInput {
  records: ResultRecord[];
  getQuestionnaire: (id: string) => Questionnaire | undefined;
  locale: LocaleCode;
  /** ISO string, injected to keep tests deterministic (not calling Date.now internally). */
  exportedAt: string;
  /** i18n translation function, used only for category.* labels. */
  t: (key: string) => string;
}

/** One score dimension in a result record (total / subscale / index). */
interface Dim {
  key: string;
  label: string;
  score: number;
  bands: Band[] | undefined;
}

function dimsOf(q: Questionnaire, r: ResultRecord, locale: LocaleCode, totalLabel: string): Dim[] {
  const dims: Dim[] = [];
  if (r.scores.totalScore !== undefined) {
    dims.push({
      key: 'total',
      label: totalLabel,
      score: r.scores.totalScore,
      bands: q.interpretation.total,
    });
  }
  for (const sub of q.scoring.subscales) {
    const v = r.scores.subscaleScores[sub.id];
    if (v !== undefined) {
      dims.push({
        key: sub.id,
        label: localize(sub.name, locale),
        score: v,
        bands: q.interpretation[sub.id],
      });
    }
  }
  for (const idx of q.scoring.indices ?? []) {
    const v = r.scores.indexScores?.[idx.id];
    if (v !== undefined) {
      dims.push({
        key: idx.id,
        label: localize(idx.name, locale),
        score: v,
        bands: q.interpretation[idx.id],
      });
    }
  }
  return dims;
}

function maxOf(bands: Band[] | undefined): number | undefined {
  return bands?.[bands.length - 1]?.max;
}

function bandBySeverity(bands: Band[] | undefined, severity: string | undefined): Band | undefined {
  if (!bands || severity === undefined) return undefined;
  return bands.find((b) => b.severity === severity);
}

function byTime(recs: ResultRecord[]): ResultRecord[] {
  return [...recs].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
}

export function buildAiDocument(input: BuildAiDocumentInput): string {
  const { records, getQuestionnaire, locale, exportedAt, t } = input;
  const s = docStrings(locale);
  const lines: string[] = [];

  lines.push(promptFor(locale));
  lines.push('');
  lines.push(`# ${s.dataHeading}`);
  lines.push(s.summaryLine(records.length, exportedAt.slice(0, 10)));

  // Group by instrument, preserving first-seen order.
  const groups = new Map<string, ResultRecord[]>();
  for (const r of records) {
    const arr = groups.get(r.instrumentId);
    if (arr) arr.push(r);
    else groups.set(r.instrumentId, [r]);
  }

  for (const [instrumentId, recs] of groups) {
    lines.push('');
    const q = getQuestionnaire(instrumentId);

    if (!q) {
      // Fallback: instrument not found → emit raw scores, don't abort.
      lines.push(`## ${instrumentId}`);
      for (const r of byTime(recs)) {
        const raw: string[] = [];
        if (r.scores.totalScore !== undefined) raw.push(`total=${r.scores.totalScore}`);
        for (const [k, v] of Object.entries(r.scores.subscaleScores)) raw.push(`${k}=${v}`);
        lines.push(`- ${r.completedAt.slice(0, 10)}: ${raw.join(', ')}`);
      }
      continue;
    }

    const categories = q.categories.map((c) => t(`category.${c}`)).join(s.sep);
    lines.push(`## ${localize(q.name, locale)}（${q.abbr}）`);
    lines.push(
      `- ${s.measures}: ${categories} · ${s.direction(q.polarity === 'higher-is-better')}`,
    );
    lines.push('');
    lines.push(`${s.recordsLabel}:`);

    const sorted = byTime(recs);
    for (const r of sorted) {
      lines.push(`- ${r.completedAt.slice(0, 10)}`);
      for (const d of dimsOf(q, r, locale, s.totalLabel)) {
        const max = maxOf(d.bands);
        const scoreText = max !== undefined ? `${d.score} / ${max}` : `${d.score}`;
        const band = bandBySeverity(d.bands, r.interpretation[d.key]);
        lines.push(
          `  - ${s.dimLine(d.label, scoreText, band ? localize(band.label, locale) : undefined, band ? localize(band.description, locale) : undefined)}`,
        );
      }
    }

    // Trend: compare first and last entry on the primary dimension (first dim, total preferred).
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (sorted.length >= 2 && first && last) {
      const primary = dimsOf(q, first, locale, s.totalLabel)[0];
      const primaryLast = dimsOf(q, last, locale, s.totalLabel).find((d) => d.key === primary?.key);
      if (primary && primaryLast) {
        const fromBand = bandBySeverity(primary.bands, first.interpretation[primary.key]);
        const toBand = bandBySeverity(primaryLast.bands, last.interpretation[primaryLast.key]);
        if (fromBand && toBand) {
          lines.push(
            s.trend(
              localize(fromBand.label, locale),
              localize(toBand.label, locale),
              primaryLast.score - primary.score,
            ),
          );
        }
      }
    }

    // Norms: for each dimension with declared norms, emit all groups from the latest record.
    if (q.norms && last) {
      const normLines: string[] = [];
      for (const d of dimsOf(q, last, locale, s.totalLabel)) {
        const spec = q.norms[d.key];
        if (!spec) continue;
        for (const g of spec.groups) {
          normLines.push(
            `- ${s.normsGroup(localize(g.label, locale), g.p25, g.p50, g.p75, g.citation)}`,
          );
        }
      }
      if (normLines.length) {
        lines.push('');
        lines.push(`${s.normsLabel}:`);
        lines.push(...normLines);
      }
    }
  }

  return lines.join('\n');
}
