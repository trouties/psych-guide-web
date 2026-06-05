import { Clock, LayoutGrid } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useBackupActions } from '@/backup/useBackupActions';
import { useBackupStatus } from '@/backup/useBackupStatus';
import BackupReminder from '@/components/BackupReminder';
import Callout from '@/components/Callout';
import ConfirmDialog from '@/components/ConfirmDialog';
import Disclaimer from '@/components/Disclaimer';
import FactorProfileChart from '@/components/FactorProfileChart';
import HistoryRow from '@/components/HistoryRow';
import Icon from '@/components/Icon';
import PrivacyLine from '@/components/PrivacyLine';
import ScaleInfo from '@/components/ScaleInfo';
import TrendChart from '@/components/TrendChart';
import { getQuestionnaire } from '@/data/registry';
import { subscalesShareAxis } from '@/design/profileLayout';
import { localize } from '@/i18n/localize';
import { resolveProvenance } from '@/i18n/provenance';
import { useLocale } from '@/i18n/useLocale';
import { useHistoryStore } from '@/storage/StorageProvider';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

function dimKeysOf(q: Questionnaire): string[] {
  return q.scoring.subscales.length > 0 ? q.scoring.subscales.map((s) => s.id) : ['total'];
}

function dimLabel(q: Questionnaire, key: string, locale: string): string {
  if (key === 'total') return '';
  const sub = q.scoring.subscales.find((s) => s.id === key);
  return sub ? localize(sub.name, locale) : key;
}

export default function HistoryPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const store = useHistoryStore();
  const [records, setRecords] = useState<ResultRecord[]>([]);
  const [recordsLoaded, setRecordsLoaded] = useState(false);

  useEffect(() => {
    void store.list().then((rows) => {
      setRecords(rows);
      setRecordsLoaded(true);
    });
  }, [store]);

  // Backup state/actions lifted to this page: shares the same ready moment as history data,
  // so the reminder banner fades in together with the content instead of appearing late via a
  // separate hook instance.
  const backup = useBackupStatus();
  const { exportNow, snooze } = useBackupActions();
  const onBackupExport = useCallback(() => {
    void (async () => {
      try {
        await exportNow();
        backup.refresh();
      } catch (err) {
        console.error('Backup export failed', err);
      }
    })();
  }, [exportNow, backup.refresh]);
  const onBackupSnooze = useCallback(() => {
    void (async () => {
      try {
        await snooze();
        backup.refresh();
      } catch (err) {
        console.error('Backup snooze failed', err);
      }
    })();
  }, [snooze, backup.refresh]);

  const ready = recordsLoaded && !backup.loading;

  const sorted = useMemo(
    () => [...records].sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [records],
  );
  const instruments = useMemo(() => [...new Set(records.map((r) => r.instrumentId))], [records]);

  const [selId, setSelId] = useState<string | null>(null);
  const [dimKey, setDimKey] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ResultRecord | null>(null);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const { id } = pendingDelete;
    await store.delete(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
    setPendingDelete(null);
  };

  const sel = selId ?? instruments[0] ?? null;
  const selQ = sel ? getQuestionnaire(sel) : undefined;
  const provenance = selQ ? resolveProvenance(selQ, locale) : undefined;
  // Co-axis subscales (SCL-90) use "profile mode": view = factor profile + each global index,
  // with secondary tab switching, one chart at a time.
  const profileMode = selQ ? subscalesShareAxis(selQ) : false;
  const viewKeys = !selQ
    ? []
    : profileMode
      ? [
          'profile',
          // Scales without a total score (SCL-90) skip the total view; keep it when present.
          ...(selQ.scoring.total.itemIds.length > 0 ? ['total'] : []),
          ...(selQ.scoring.indices?.map((i) => i.id) ?? []),
        ]
      : dimKeysOf(selQ);
  const curView = dimKey && viewKeys.includes(dimKey) ? dimKey : (viewKeys[0] ?? 'total');
  const viewLabel = (q: Questionnaire, key: string): string => {
    if (key === 'profile') return t('history.profile.tab');
    if (key === 'total') return t('result.total');
    if (q.scoring.indices?.some((i) => i.id === key)) return key.toUpperCase();
    return dimLabel(q, key, locale);
  };
  const selRecords = useMemo(
    () =>
      sorted
        .filter((r) => r.instrumentId === sel)
        .slice()
        .reverse(), // oldest → newest for the chart
    [sorted, sel],
  );

  // Before ready (either history or backup status not yet loaded), keep a stable empty container
  // to avoid rendering the empty state or letting the reminder appear late.
  // IDB reads typically take only a few tens of milliseconds and are imperceptible.
  // Once ready, the whole section fades in at once.
  if (!ready) {
    return <section className="history-wrap" aria-busy="true" />;
  }

  if (records.length === 0) {
    return (
      <section className="history-wrap">
        <div className="fade" style={{ maxWidth: 560, margin: '0 auto' }}>
          <Callout
            variant="empty"
            tone="note"
            icon={Clock}
            title={t('history.empty')}
            text={t('history.emptyHint')}
            actions={
              <Link className="cal-btn cal-btn--primary" to="/">
                <Icon icon={LayoutGrid} size={15} />
                {t('history.toLibrary')}
              </Link>
            }
          />
          <div className="hist-empty-foot">
            <PrivacyLine />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="history-wrap fade">
      <div className="spread">
        <h1 className="page-title">{t('history.title')}</h1>
        <PrivacyLine />
      </div>

      <BackupReminder
        shouldRemind={backup.shouldRemind}
        unbackedCount={backup.unbackedCount}
        onExport={onBackupExport}
        onSnooze={onBackupSnooze}
      />

      <Disclaimer />

      {selQ ? (
        <div className="panel trend-panel">
          <div className="trend-head">
            <div className="seg trend-scale" role="group" aria-label={t('nav.library')}>
              {instruments.map((iid) => {
                const q = getQuestionnaire(iid);
                return (
                  <button
                    key={iid}
                    type="button"
                    className={sel === iid ? 'on' : ''}
                    onClick={() => {
                      setSelId(iid);
                      setDimKey(null);
                    }}
                  >
                    {q ? q.abbr : iid}
                  </button>
                );
              })}
            </div>
            {viewKeys.length > 1 ? (
              <div className="seg trend-dim" role="group">
                {viewKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={curView === k ? 'on' : ''}
                    onClick={() => setDimKey(k)}
                  >
                    {viewLabel(selQ, k)}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {curView === 'profile' ? (
            <FactorProfileChart records={selRecords} q={selQ} />
          ) : (
            <TrendChart records={selRecords} questionnaire={selQ} dimKey={curView} />
          )}
          <div className="trend-cap">
            <span className="mono">{t('history.trend')}</span>
            {provenance ? <ScaleInfo q={selQ} provenance={provenance} align="right" /> : null}
          </div>
        </div>
      ) : null}

      <div className="timeline">
        {sorted.map((r) => (
          <HistoryRow
            key={r.id}
            record={r}
            questionnaire={getQuestionnaire(r.instrumentId)}
            onDelete={() => setPendingDelete(r)}
          />
        ))}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={t('history.delete')}
        message={t('history.deleteConfirm')}
        confirmLabel={t('history.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
