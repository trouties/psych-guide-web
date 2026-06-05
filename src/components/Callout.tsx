import { CheckCircle2, Info, Lightbulb, type LucideIcon, ShieldCheck, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';

/** Tone: determines the semantic color and default icon. No caution/warning tone (removed in final design). */
export type CalloutTone = 'info' | 'privacy' | 'note' | 'positive';
/** Variant: inline notice bar / guidance card / empty state / nearby coachmark. */
export type CalloutVariant = 'inline' | 'card' | 'empty' | 'coach';

interface ToneMeta {
  solid: string;
  soft: string;
  icon: LucideIcon;
}

function toneMeta(tone: CalloutTone): ToneMeta {
  switch (tone) {
    case 'privacy':
      return { solid: 'var(--privacy)', soft: 'var(--privacy-soft)', icon: ShieldCheck };
    case 'positive':
      return { solid: 'var(--positive)', soft: 'var(--positive-soft)', icon: CheckCircle2 };
    case 'note':
      return { solid: 'var(--fg-3)', soft: 'var(--bg-3)', icon: Lightbulb };
    default:
      return { solid: 'var(--accent)', soft: 'var(--accent-soft)', icon: Info };
  }
}

export interface CalloutProps {
  tone?: CalloutTone;
  variant?: CalloutVariant;
  /** Overrides the default icon. */
  icon?: LucideIcon;
  title?: string;
  text?: string;
  actions?: ReactNode;
  /** Dismissible; when storageKey is provided, the dismissed state is persisted in localStorage (prefix: pg-guide:). */
  dismissible?: boolean;
  storageKey?: string;
  children?: ReactNode;
}

/**
 * General-purpose guidance/notice component. Multiple tones × multiple variants, dismissible.
 * Used for the first-visit welcome card, history empty state, in-page privacy/notice bars, and coachmarks.
 */
export default function Callout({
  tone = 'info',
  variant = 'inline',
  icon,
  title,
  text,
  actions,
  dismissible,
  storageKey,
  children,
}: CalloutProps) {
  const { t } = useTranslation();
  const m = toneMeta(tone);
  const key = storageKey ? `pg-guide:${storageKey}` : null;
  const [open, setOpen] = useState(() => {
    try {
      return !(key && localStorage.getItem(key) === '1');
    } catch {
      return true;
    }
  });
  if (!open) return null;

  const dismiss = () => {
    try {
      if (key) localStorage.setItem(key, '1');
    } catch {
      // localStorage unavailable — degrade silently: still close this time.
    }
    setOpen(false);
  };

  const Glyph = icon ?? m.icon;
  const vars = { '--cal-solid': m.solid, '--cal-soft': m.soft } as React.CSSProperties;

  if (variant === 'empty') {
    return (
      <div className="cal cal-empty" style={vars}>
        <span className="cal-empty-ic">
          <Icon icon={Glyph} size={26} />
        </span>
        {title ? <div className="cal-empty-title">{title}</div> : null}
        {text ? <div className="cal-empty-text">{text}</div> : null}
        {actions ? (
          <div className="cal-actions" style={{ justifyContent: 'center', marginTop: 4 }}>
            {actions}
          </div>
        ) : null}
      </div>
    );
  }

  if (variant === 'coach') {
    return (
      <div className="coach" style={vars}>
        {title ? <p className="coach-title">{title}</p> : null}
        {text ? <p className="coach-text">{text}</p> : null}
        {children}
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className="cal cal--card" style={vars}>
        <div className="cal-inner">
          <span className="cal-ic">
            <Icon icon={Glyph} size={22} />
          </span>
          <div className="cal-body">
            {title ? <p className="cal-title">{title}</p> : null}
            {text ? <p className="cal-text">{text}</p> : null}
            {actions ? <div className="cal-actions">{actions}</div> : null}
          </div>
          {dismissible ? (
            <button
              type="button"
              className="cal-x"
              onClick={dismiss}
              aria-label={t('common.close')}
            >
              <Icon icon={X} size={16} />
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="cal" style={vars} role="note">
      <span className="cal-ic">
        <Icon icon={Glyph} size={19} />
      </span>
      <div className="cal-body">
        {title ? <p className="cal-title">{title}</p> : null}
        {text ? <p className="cal-text">{text}</p> : null}
        {actions ? <div className="cal-actions">{actions}</div> : null}
      </div>
      {dismissible ? (
        <button type="button" className="cal-x" onClick={dismiss} aria-label={t('common.close')}>
          <Icon icon={X} size={16} />
        </button>
      ) : null}
    </div>
  );
}
