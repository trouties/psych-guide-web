import {
  dimColorRoles,
  dimPosition,
  dimUsesGradient,
  formatScore,
  type SevColorRoles,
  sevIndexOfBand,
  sevPos,
  URGENT_THRESHOLD,
} from '@/design/severity';
import { localize } from '@/i18n/localize';
import { resolveProvenance } from '@/i18n/provenance';
import {
  bandsForDim,
  dimMax,
  dimMin,
  isContinuousDim,
  isHigherBetter,
  isVerdictDim,
} from '@/scoring/dimensions';
import { bandFor, score as scoreFn } from '@/scoring/score';
import type { LocaleCode } from '@/types/i18n';
import type { LocaleProvenance, Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

export interface ReportBandView {
  min: number;
  max: number;
  severity: string;
  label: string;
  rangeText: string;
  sevIdx: number;
  isResult: boolean;
}
export interface ReportDim {
  key: string;
  name: string;
  score: number;
  scoreText: string;
  maxText: string;
  continuous: boolean;
  verdict: boolean;
  render: 'band' | 'gradient';
  bands: ReportBandView[];
  resultIdx: number; // band render
  position: number; // gradient render (0..1)
  lowText: string;
  highText: string;
  bandLabel: string | null;
  bandDescription: string | null;
  colors: SevColorRoles;
}
export interface ReportSummaryChip {
  key: string;
  name: string;
  score: number;
  label: string;
  scoreText: string;
  colors: SevColorRoles;
}
export interface ReportModel {
  id: string;
  abbr: string;
  name: string;
  version: string;
  completedAt: string;
  generatedAt: string;
  multi: boolean;
  summary: ReportSummaryChip[];
  dims: ReportDim[];
  items: { no: number; stem: string; optionText: string; value: number }[] | null;
  trend: ReportTrend | null;
  urgent: boolean;
  source: { kind: LocaleProvenance['kind'] | ''; citation: string } | null;
}
export interface ReportTrend {
  dimKey: string;
  max: number;
  positive: boolean;
  bands: { min: number; max: number; sevIdx: number }[];
  points: { iso: string; value: number; color: string }[];
}

export interface BuildOptions {
  includeItems: boolean;
  includeTrend: boolean;
}

function buildDim(
  q: Questionnaire,
  dimKey: string,
  name: string,
  value: number,
  severity: string | undefined,
  locale: LocaleCode,
): ReportDim {
  const continuous = isContinuousDim(q, dimKey);
  const verdict = isVerdictDim(q, dimKey);
  const positive = isHigherBetter(q);
  const bands = bandsForDim(q, dimKey);
  const hit = bandFor(bands, value, continuous);
  const resultIdx = Math.max(0, hit ? bands.indexOf(hit) : -1);
  const render: 'band' | 'gradient' = dimUsesGradient(q, dimKey) ? 'gradient' : 'band';
  const colors = dimColorRoles(q, dimKey, value, severity ?? hit?.severity);
  const min = dimMin(q, dimKey);
  const max = dimMax(q, dimKey);
  return {
    key: dimKey,
    name,
    score: value,
    scoreText: formatScore(value, continuous),
    maxText: formatScore(max, continuous),
    continuous,
    verdict,
    render,
    bands: bands.map((b, i) => ({
      min: b.min,
      max: b.max,
      severity: b.severity,
      label: localize(b.label, locale),
      rangeText: verdict
        ? localize(b.label, locale)
        : `${formatScore(b.min, continuous)}–${formatScore(b.max, continuous)}`,
      sevIdx: sevPos(i, bands.length, positive),
      isResult: i === resultIdx,
    })),
    resultIdx,
    position: dimPosition(q, dimKey, value),
    lowText: formatScore(min, continuous),
    highText: formatScore(max, continuous),
    bandLabel: hit ? localize(hit.label, locale) : null,
    bandDescription: hit ? localize(hit.description, locale) : null,
    colors,
  };
}

function buildItems(
  q: Questionnaire,
  answers: Record<string, number>,
  locale: LocaleCode,
): ReportModel['items'] {
  return q.items.map((it, i) => {
    const v = answers[it.id] ?? 0;
    const opt = it.options.find((o) => o.value === v);
    const optionText = opt?.label ? localize(opt.label, locale) : String(v);
    return { no: i + 1, stem: localize(it.text, locale), optionText, value: v };
  });
}

function trendDimKey(q: Questionnaire): string {
  return q.scoring.subscales[0]?.id ?? 'total';
}

function dimScoreOf(r: ResultRecord, dimKey: string): number {
  if (dimKey === 'total') return r.scores.totalScore ?? 0;
  return r.scores.subscaleScores[dimKey] ?? r.scores.indexScores?.[dimKey] ?? 0;
}

function buildTrend(q: Questionnaire, records: ResultRecord[], dimKey: string): ReportTrend | null {
  const sorted = [...records].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  if (sorted.length < 2) return null;
  const positive = isHigherBetter(q);
  const rawBands = q.interpretation[dimKey] ?? q.interpretation.total ?? [];
  const bands = rawBands.map((b, i) => ({
    min: b.min,
    max: b.max,
    sevIdx: sevPos(i, rawBands.length, positive),
  }));
  return {
    dimKey,
    max: dimMax(q, dimKey) || 1,
    positive,
    bands,
    points: sorted.map((r) => {
      const v = dimScoreOf(r, dimKey);
      return {
        iso: r.completedAt,
        value: v,
        color: dimColorRoles(q, dimKey, v, r.interpretation[dimKey]).solid,
      };
    }),
  };
}

/**
 * Convert questionnaire data and the current attempt into a render-agnostic ReportModel
 * (pure function; locale is passed explicitly).
 */
export function buildReportModel(
  q: Questionnaire,
  records: ResultRecord[],
  current: { answers: Record<string, number>; completedAt: string },
  locale: LocaleCode,
  opts: BuildOptions,
  generatedAt: string,
): ReportModel {
  const result = scoreFn(q, current.answers);
  const multi = q.scoring.subscales.length > 0;
  const positive = isHigherBetter(q);

  const subDims = q.scoring.subscales.map((s) =>
    buildDim(
      q,
      s.id,
      localize(s.name, locale),
      result.subscaleScores[s.id] ?? 0,
      result.interpretation[s.id]?.severity,
      locale,
    ),
  );
  const globalDims: ReportDim[] = [
    ...(q.scoring.total.itemIds.length > 0
      ? [
          buildDim(
            q,
            'total',
            localize(q.name, locale),
            result.totalScore,
            result.interpretation.total?.severity,
            locale,
          ),
        ]
      : []),
    ...(q.scoring.indices ?? []).map((idx) =>
      buildDim(
        q,
        idx.id,
        localize(idx.name, locale),
        result.indexScores?.[idx.id] ?? 0,
        result.interpretation[idx.id]?.severity,
        locale,
      ),
    ),
  ];
  const dims = multi ? [...subDims, ...globalDims] : globalDims;

  const summary: ReportSummaryChip[] = multi
    ? [...subDims, ...globalDims].map((d) => ({
        key: d.key,
        name: d.name,
        score: d.score,
        label: d.bandLabel ?? '',
        scoreText: d.scoreText,
        colors: d.colors,
      }))
    : [];

  const urgent = multi
    ? q.scoring.subscales.some(
        (s) =>
          sevIndexOfBand(q.interpretation[s.id] ?? [], result.interpretation[s.id], positive) >=
          URGENT_THRESHOLD,
      )
    : sevIndexOfBand(q.interpretation.total ?? [], result.interpretation.total, positive) >=
      URGENT_THRESHOLD;

  const prov = resolveProvenance(q, locale);

  const items = opts.includeItems ? buildItems(q, current.answers, locale) : null;
  const tKey = trendDimKey(q);
  const trend = opts.includeTrend ? buildTrend(q, records, tKey) : null;

  return {
    id: q.id,
    abbr: q.abbr,
    name: localize(q.name, locale),
    version: q.version,
    completedAt: current.completedAt,
    generatedAt,
    multi,
    summary,
    dims,
    items,
    trend,
    urgent,
    source: { kind: prov?.kind ?? '', citation: q.citation },
  };
}
