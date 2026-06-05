import { ChevronRight, Download, Share2, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAiAnalysis } from '@/ai-export/useAiAnalysis';
import Callout from '@/components/Callout';
import ConfirmDialog from '@/components/ConfirmDialog';
import Icon from '@/components/Icon';

const CONSENT_KEY = 'pg-ai-consent';

function hasConsented(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === '1';
  } catch {
    return false;
  }
}

export default function AiAnalysisCard() {
  const { t } = useTranslation();
  const { hasHistory, canShare, outcome, shareForAnalysis } = useAiAnalysis();
  const [showConsent, setShowConsent] = useState(false);

  const onShareClick = () => {
    if (!hasConsented()) {
      setShowConsent(true);
      return;
    }
    void shareForAnalysis();
  };

  const onConfirm = () => {
    try {
      localStorage.setItem(CONSENT_KEY, '1');
    } catch {
      // localStorage unavailable: proceed this time, confirm again next time.
    }
    setShowConsent(false);
    void shareForAnalysis();
  };

  const statusMsg =
    outcome === 'shared'
      ? t('data.ai.statusShared')
      : outcome === 'downloaded'
        ? t('data.ai.statusDownloaded')
        : '';

  const BtnIcon = canShare ? Share2 : Download;

  return (
    <section className="ai-card">
      <div className="ai-head">
        <span className="ai-ic" aria-hidden="true">
          <Icon icon={Sparkles} size={22} />
        </span>
        <div>
          <h2 className="ai-title">{t('data.ai.title')}</h2>
          <p className="ai-body">{t('data.ai.body')}</p>
        </div>
      </div>

      <Callout tone="privacy" variant="inline" icon={ShieldAlert} text={t('data.ai.privacy')} />

      <div className="ai-cta">
        <button
          type="button"
          className={`btn btn--primary${hasHistory ? '' : ' btn--disabled'}`}
          disabled={!hasHistory}
          onClick={onShareClick}
        >
          <Icon icon={BtnIcon} size={17} />
          {canShare ? t('data.ai.share') : t('data.ai.download')}
        </button>

        {!hasHistory ? <p className="submit-hint">{t('data.ai.emptyHint')}</p> : null}
        {statusMsg ? (
          <p className="data-status" role="status">
            {statusMsg}
          </p>
        ) : null}
      </div>

      <details className="ai-how">
        <summary>
          <span className="chev" aria-hidden="true">
            <Icon icon={ChevronRight} size={16} />
          </span>
          {t('data.ai.howTitle')}
        </summary>
        <ol className="ai-steps">
          <li>{t('data.ai.how1')}</li>
          <li>{t('data.ai.how2')}</li>
          <li>{t('data.ai.how3')}</li>
          <li>{t('data.ai.how4')}</li>
        </ol>
      </details>

      <ConfirmDialog
        open={showConsent}
        icon={ShieldCheck}
        title={t('data.ai.consentTitle')}
        message={t('data.ai.consentBody')}
        confirmLabel={t('data.ai.consentConfirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={onConfirm}
        onCancel={() => setShowConsent(false)}
      />
    </section>
  );
}
