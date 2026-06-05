import { Info, Search, SearchX, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Callout from '@/components/Callout';
import DevNotice from '@/components/DevNotice';
import GuideEntry from '@/components/GuideEntry';
import Icon from '@/components/Icon';
import QuestionnaireList from '@/components/QuestionnaireList';
import { questionnaires } from '@/data/registry';
import { matchRestrictedScale } from '@/data/restricted-scales';
import { useDrafts } from '@/draft/useDrafts';
import { collectCategoryLabels } from '@/search/category-labels';
import { loadPinyin, type PinyinConverter } from '@/search/pinyin';
import { addPinyin, buildIndex, searchScales } from '@/search/scale-search';

export default function LibraryPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  // Pinyin converter is lazily loaded (pinyin-pro is a separate chunk); non-pinyin search works normally before it loads.
  const [pinyinConverter, setPinyinConverter] = useState<PinyinConverter | null>(null);
  const draftIds = useDrafts();

  useEffect(() => {
    let cancelled = false;
    void loadPinyin().then((converter) => {
      // converter is a function; must wrap it so setState treats it as a value, not an updater.
      if (!cancelled) setPinyinConverter(() => converter);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Filter chips are ordered by "first scale position for each category", inheriting the general order from DISPLAY_ORDER without needing separate maintenance.
  const categories = useMemo(() => [...new Set(questionnaires.flatMap((q) => q.categories))], []);

  // Search index: multilingual names / normalized abbreviations / category labels in all locales; enhanced with pinyin once loaded.
  const index = useMemo(() => {
    const base = buildIndex(questionnaires, collectCategoryLabels());
    return pinyinConverter ? addPinyin(base, pinyinConverter) : base;
  }, [pinyinConverter]);

  const filtered = useMemo(() => {
    const hits = searchScales(index, query);
    return questionnaires.filter(
      (item) => hits.has(item.id) && (!category || item.categories.includes(category)),
    );
  }, [index, query, category]);

  // When the search query matches a scale excluded for copyright reasons, show a calm copyright notice rather than the generic empty state.
  const restrictedId = useMemo(() => matchRestrictedScale(query), [query]);

  return (
    <section className="fade">
      <DevNotice />
      <GuideEntry />
      <div className="lib-head">
        <h1 className="page-title lib-title">{t('nav.library')}</h1>
        <div className="search-field">
          <Icon icon={Search} size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('library.searchPlaceholder')}
            aria-label={t('library.searchPlaceholder')}
          />
          {query ? (
            <button
              type="button"
              className="clearx"
              aria-label={t('common.clear')}
              onClick={() => setQuery('')}
            >
              <Icon icon={X} size={16} />
            </button>
          ) : null}
        </div>
        {restrictedId ? (
          <Callout
            tone="note"
            icon={Info}
            title={t(`library.restricted.${restrictedId}.title`)}
            text={t(`library.restricted.${restrictedId}.text`)}
          />
        ) : null}
        {categories.length > 1 ? (
          <div className="filters">
            <button
              type="button"
              className={category === null ? 'chip on' : 'chip'}
              onClick={() => setCategory(null)}
            >
              {t('library.all')}
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className={category === c ? 'chip on' : 'chip'}
                onClick={() => setCategory((cur) => (cur === c ? null : c))}
              >
                {t(`category.${c}`, { defaultValue: c })}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        restrictedId ? null : (
          <div className="empty">
            <Icon icon={SearchX} size={28} />
            <div className="empty-title">{t('library.emptyTitle')}</div>
            <div className="empty-hint">{t('library.emptyHint')}</div>
          </div>
        )
      ) : (
        <QuestionnaireList questionnaires={filtered} draftIds={draftIds} />
      )}
    </section>
  );
}
