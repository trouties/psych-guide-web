import { ArrowLeft, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router-dom';
import Callout from '@/components/Callout';
import GuideDomainList from '@/components/GuideDomainList';
import GuideScaleList from '@/components/GuideScaleList';
import Icon from '@/components/Icon';
import PrivacyLine from '@/components/PrivacyLine';
import { findGuideNode, GUIDE_DOMAINS, guideParentChain, isDirectScale } from '@/data/guide';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';

/**
 * Pre-assessment guide page. Adapts to the hierarchy based on :nodeId:
 *  - No nodeId → root 6 domains (Level 1)
 *  - Branch node → sub-domain list (Level 2)
 *  - Multi-scale leaf → scale card list (Level 3)
 *  - Single-scale leaf → redirect to that scale's intro page (deep-link fallback)
 */
export default function GuidePage() {
  const { nodeId } = useParams();
  const locale = useLocale();
  const { t } = useTranslation();

  if (!nodeId) {
    return (
      <section className="guide fade" key={nodeId ?? 'root'}>
        <h1 className="page-title">{t('guide.q1')}</h1>
        <GuideDomainList nodes={GUIDE_DOMAINS} />
      </section>
    );
  }

  const node = findGuideNode(nodeId);
  if (!node) return <Navigate to="/guide" replace />;

  const direct = isDirectScale(node);
  if (direct) return <Navigate to={`/q/${direct.id}`} replace />;

  const chain = guideParentChain(nodeId);
  const parent = chain[chain.length - 2];
  const backTo = parent ? `/guide/${parent.id}` : '/guide';
  const ctx = chain.map((n) => localize(n.label, locale)).join(' › ');

  return (
    <section className="guide fade" key={nodeId ?? 'root'}>
      <Link className="intro-back" to={backTo}>
        <Icon icon={ArrowLeft} size={16} />
        {t('guide.back')}
      </Link>
      <div className="guide-ctx">{ctx}</div>

      {node.children ? (
        <>
          <h1 className="page-title">
            {node.question ? localize(node.question, locale) : t('guide.questionFallback')}
          </h1>
          <GuideDomainList nodes={node.children} />
        </>
      ) : (
        <>
          <h1 className="page-title">{t('guide.scalesTitle')}</h1>
          <Callout tone="note" icon={Info} text={t('guide.notDiagnosis')} />
          <GuideScaleList scales={node.scales ?? []} from={`/guide/${nodeId}`} />
          <PrivacyLine />
        </>
      )}
    </section>
  );
}
