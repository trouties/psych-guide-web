import type { CSSProperties } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtDate } from '@/design/date';
import { factorCode, sharedCutoffs } from '@/design/profileLayout';
import { dimColorRoles, formatScore } from '@/design/severity';
import { useElementWidth } from '@/hooks/useElementWidth';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';
import { dimMax, dimMin } from '@/scoring/dimensions';
import { bandFor } from '@/scoring/score';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

function factorScore(record: ResultRecord, dimKey: string): number {
  return record.scores.subscaleScores[dimKey] ?? 0;
}

/**
 * SCL-90 factor profile chart: plots all factors that share the same y-axis (mean 1–5, same band set)
 * along the x-axis so the overall symptom profile is visible in one chart. Overlays only two profile
 * lines — latest (solid + per-factor severity dots) and previous (faded); draws p25–p75 whiskers +
 * median tick for each normed factor; draws a full-width dashed cutoff line at the positive threshold.
 * Click any factor column to see its meaning and population comparison.
 *
 * viewBox width = actual container width (useElementWidth), 1 SVG unit = 1 CSS px,
 * font size/stroke width do not scale with the container — same pattern as TrendChart.
 * records must be in ascending time order (oldest → newest).
 */
export default function FactorProfileChart({
  records,
  q,
}: {
  records: ResultRecord[];
  q: Questionnaire;
}) {
  const locale = useLocale();
  const { t } = useTranslation();
  const { ref, width } = useElementWidth<HTMLDivElement>();

  const factors = q.scoring.subscales;
  const latest = records[records.length - 1];
  const prev = records.length >= 2 ? records[records.length - 2] : undefined;
  // Default meaning panel: the factor with the highest score in the most recent record
  const [inspect, setInspect] = useState(() => {
    if (!latest) return 0;
    let best = 0;
    let bestV = -Infinity;
    factors.forEach((s, i) => {
      const v = factorScore(latest, s.id);
      if (v > bestV) {
        bestV = v;
        best = i;
      }
    });
    return best;
  });

  if (width <= 0) return <div ref={ref} className="profile-box" />;
  if (!latest || factors.length === 0) return <div ref={ref} className="profile-box" />;

  const W = Math.max(320, Math.round(width));
  const H = Math.round(Math.min(320, Math.max(240, W * 0.42)));
  const padL = 30;
  const padR = 14;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const first = factors[0];
  const vMin = first ? dimMin(q, first.id) : 1;
  const vMax = first ? dimMax(q, first.id) : 5;
  const span = vMax - vMin || 1;
  const yOf = (v: number) => padT + (1 - (v - vMin) / span) * plotH;
  const n = factors.length;
  const xOf = (i: number) => padL + ((i + 0.5) / n) * plotW;
  const colW = plotW / n;

  const lineOf = (r: ResultRecord) =>
    factors.map((s, i) => `${xOf(i).toFixed(1)},${yOf(factorScore(r, s.id)).toFixed(1)}`).join(' ');

  const cutoffs = sharedCutoffs(q);
  // Integer ticks vMin..vMax (SCL-90 → 1,2,3,4,5)
  const ticks: number[] = [];
  for (let v = Math.ceil(vMin); v <= Math.floor(vMax); v += 1) ticks.push(v);

  const cur = factors[inspect] ?? first;
  const curBands = cur ? (q.interpretation[cur.id] ?? []) : [];
  const curScore = cur ? factorScore(latest, cur.id) : 0;
  const curHit = cur ? bandFor(curBands, curScore, true) : undefined;
  const curNorm = cur ? q.norms?.[cur.id]?.groups[0] : undefined;
  // Meaning panel color: same color derivation as the result page / history chip (SCL-90 factors have norms → continuous interpolation).
  const curColors = cur
    ? dimColorRoles(q, cur.id, curScore, latest.interpretation[cur.id])
    : dimColorRoles(q, '', 0);

  return (
    <div ref={ref} className="profile-box">
      <svg
        className="profile2 fade-soft"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={localize(q.name, locale)}
      >
        {/* y grid lines + tick labels */}
        {ticks.map((v) => {
          const y = yOf(v);
          return (
            <g key={`y-${v}`}>
              {v > vMin ? <line x1={padL} y1={y} x2={W - padR} y2={y} className="grid" /> : null}
              <text x={padL - 7} y={y + 3.5} className="ytick" textAnchor="end">
                {v}
              </text>
            </g>
          );
        })}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} className="axis" />
        <line x1={padL} y1={padT + plotH} x2={W - padR} y2={padT + plotH} className="axis" />

        {/* Norm whiskers (p25–p75) + median tick, only for normed factors */}
        {factors.map((s, i) => {
          const g = q.norms?.[s.id]?.groups[0];
          if (!g) return null;
          const x = xOf(i);
          return (
            <g key={`norm-${s.id}`}>
              <line x1={x} y1={yOf(g.p75)} x2={x} y2={yOf(g.p25)} className="norm-band" />
              <line x1={x - 5} y1={yOf(g.p50)} x2={x + 5} y2={yOf(g.p50)} className="norm-mid" />
            </g>
          );
        })}

        {/* Positive-threshold dashed cutoff line */}
        {cutoffs.map((c) => {
          const y = yOf(c);
          return (
            <g key={`cut-${c}`}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} className="cutoff-line" />
              <text x={W - padR} y={y - 5} className="cutoff-lab" textAnchor="end">
                {t('history.profile.cutoff')} {formatScore(c, true)}
              </text>
            </g>
          );
        })}

        {/* Profile lines: previous (faded) + latest (solid) */}
        {prev ? <polyline points={lineOf(prev)} className="rec-line prev" fill="none" /> : null}
        <polyline points={lineOf(latest)} className="rec-line latest" fill="none" />

        {/* Latest-record per-factor severity dots + score labels (consistent with TrendChart: label directly on the dot) */}
        {factors.map((s, i) => {
          const v = factorScore(latest, s.id);
          const x = xOf(i);
          const y = yOf(v);
          return (
            <g key={`dot-${s.id}`}>
              <circle
                cx={x}
                cy={y}
                r={4.5}
                style={{ fill: dimColorRoles(q, s.id, v, latest.interpretation[s.id]).solid }}
                stroke="var(--bg-2)"
                strokeWidth={2}
              />
              <text x={x} y={y - 9} className="ptlabel" textAnchor="middle">
                {formatScore(v, true)}
              </text>
            </g>
          );
        })}

        {/* x-axis factor codes + clickable column hit areas */}
        {factors.map((s, i) => {
          const x = xOf(i);
          return (
            <g key={`x-${s.id}`}>
              <text x={x} y={H - 10} className="xcode" textAnchor="middle">
                {factorCode(s.id)}
              </text>
              <rect
                x={x - colW / 2}
                y={padT}
                width={colW}
                height={plotH}
                className={`col-hit${i === inspect ? ' on' : ''}`}
                onClick={() => setInspect(i)}
                role="button"
                aria-label={localize(s.name, locale)}
              />
            </g>
          );
        })}
      </svg>

      <div className="profile-legend">
        <span className="pl-item">
          <span className="pl-line" />
          <span className="pl-d">
            {t('history.profile.latestLabel', { date: fmtDate(latest.completedAt) })}
          </span>
        </span>
        {prev ? (
          <span className="pl-item">
            <span className="pl-line prev" />
            <span className="pl-d">
              {t('history.profile.previousLabel', { date: fmtDate(prev.completedAt) })}
            </span>
          </span>
        ) : null}
        {q.norms ? (
          <span className="pl-item">
            <span className="pl-norm" />
            <span className="pl-d">{t('history.profile.normRef')}</span>
          </span>
        ) : null}
      </div>

      {cur ? (
        <div
          className="bs-desc"
          style={
            {
              '--seg-soft': curColors.soft,
              '--seg-solid': curColors.solid,
              '--seg-on': curColors.on,
            } as CSSProperties
          }
        >
          <div className="bs-desc-head">
            <span className="bs-desc-lab">
              <span className="dot" />
              {localize(cur.name, locale)}
              {curHit ? ` · ${localize(curHit.label, locale)}` : ''}
            </span>
          </div>
          <p>
            {curHit ? localize(curHit.description, locale) : ''}
            {curNorm
              ? ` ${t('history.profile.normCompare', {
                  p50: formatScore(curNorm.p50, true),
                  p25: formatScore(curNorm.p25, true),
                  p75: formatScore(curNorm.p75, true),
                })}`
              : ''}
          </p>
        </div>
      ) : null}
    </div>
  );
}
