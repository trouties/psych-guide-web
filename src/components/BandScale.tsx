import { Check, CornerUpLeft } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';
import { formatScore, sevPos } from '@/design/severity';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';
import { bandsForDim, isContinuousDim, isHigherBetter, isVerdictDim } from '@/scoring/dimensions';
import { bandFor } from '@/scoring/score';
import type { Band, Questionnaire } from '@/types/questionnaire';

/** Maps a band index to the component's inline --seg-* local variables (soft/solid/on). */
function segVars(idx: number): CSSProperties {
  return {
    '--seg-soft': `var(--sev-${idx}-soft)`,
    '--seg-solid': `var(--sev-${idx})`,
    '--seg-on': `var(--sev-${idx}-on)`,
  } as CSSProperties;
}

function BandDesc({
  band,
  idx,
  isResult,
  onReset,
}: {
  band: Band;
  idx: number;
  isResult: boolean;
  onReset: () => void;
}) {
  const locale = useLocale();
  const { t } = useTranslation();
  return (
    <div className="bs-desc" style={segVars(idx)}>
      <div className="bs-desc-head">
        <span className="bs-desc-lab">
          <span className="dot" />
          {localize(band.label, locale)}
        </span>
        {!isResult ? (
          <button type="button" className="bs-reset" onClick={onReset}>
            <Icon icon={CornerUpLeft} size={13} />
            {t('band.myResult')}
          </button>
        ) : null}
      </div>
      <p>{localize(band.description, locale)}</p>
    </div>
  );
}

/**
 * Segmented band scale (finalized segmented variant): shows all severity bands for a dimension,
 * highlights the current band, and lets the user click any band to read its meaning;
 * a "back to my result" button appears when a non-current band is selected.
 * No floating pointer, no selection border.
 */
export default function BandScale({
  q,
  dimKey,
  score,
  dimName,
}: {
  q: Questionnaire;
  dimKey: string;
  score: number;
  dimName?: string | undefined;
}) {
  const locale = useLocale();
  const { t } = useTranslation();
  const bands = bandsForDim(q, dimKey);
  const continuous = isContinuousDim(q, dimKey);
  const positive = isHigherBetter(q);
  // Verdict-dimension bands are categories (negative/positive), not numeric ranges:
  // labels use the category name, and 0/1 are codes only — not displayed as scores.
  const verdict = isVerdictDim(q, dimKey);
  const n = bands.length;
  const hit = bandFor(bands, score, continuous);
  const resultIdx = Math.max(0, hit ? bands.indexOf(hit) : -1);
  const [inspect, setInspect] = useState(resultIdx);

  if (n === 0) return null;
  const last = bands[n - 1];
  const currentIdx = bands[inspect] ? inspect : resultIdx;
  const current = bands[currentIdx];
  if (!last || !current) return null;

  return (
    <div className="bs">
      {dimName ? (
        <div className="bs-title">
          <span className="bs-dim">{dimName}</span>
          {!verdict ? (
            <span className="bs-now">
              {t('band.score')} <b>{formatScore(score, continuous)}</b> /{' '}
              {formatScore(last.max, continuous)}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="bs-track" role="group" aria-label="severity bands">
        {bands.map((b, i) => {
          const idx = sevPos(i, n, positive);
          return (
            <button
              key={b.severity}
              type="button"
              className={`bs-seg${i === resultIdx ? ' is-result' : ''}${i === inspect ? ' is-active' : ''}`}
              style={segVars(idx)}
              onClick={() => setInspect(i)}
              aria-label={
                verdict
                  ? localize(b.label, locale)
                  : `${localize(b.label, locale)} ${formatScore(b.min, continuous)}-${formatScore(b.max, continuous)}`
              }
              aria-pressed={i === inspect}
            >
              {/* Structural cue (shown by CSS when data-cues="on"): non-color locator checkmark for the result band */}
              {i === resultIdx ? (
                <span className="bs-mark">
                  <Icon icon={Check} size={13} strokeWidth={3} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="bs-ranges">
        {bands.map((b, i) => (
          <span
            key={b.severity}
            className={`bs-range${verdict ? ' bs-range--cat' : ''}${i === inspect ? ' on' : ''}`}
            style={segVars(sevPos(i, n, positive))}
          >
            {verdict
              ? localize(b.label, locale)
              : `${formatScore(b.min, continuous)}–${formatScore(b.max, continuous)}`}
          </span>
        ))}
      </div>
      <BandDesc
        band={current}
        idx={sevPos(currentIdx, n, positive)}
        isResult={inspect === resultIdx}
        onReset={() => setInspect(resultIdx)}
      />
    </div>
  );
}
