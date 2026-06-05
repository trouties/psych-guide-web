import { LayoutGrid } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Icon from '@/components/Icon';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <section className="notfound-wrap empty big fade">
      <div className="empty-title">{t('notFound.title')}</div>
      <div className="empty-hint">{t('notFound.hint')}</div>
      <Link className="btn btn--primary" to="/" style={{ marginTop: 8 }}>
        <Icon icon={LayoutGrid} size={17} />
        {t('history.toLibrary')}
      </Link>
    </section>
  );
}
