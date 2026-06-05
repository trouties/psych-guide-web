import { Download, Upload } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBackupActions } from '@/backup/useBackupActions';
import { useBackupStatus } from '@/backup/useBackupStatus';
import AiAnalysisCard from '@/components/AiAnalysisCard';
import DataStatus from '@/components/DataStatus';
import Icon from '@/components/Icon';
import PrivacyLine from '@/components/PrivacyLine';
import { useHistoryStore } from '@/storage/StorageProvider';

export default function DataPage() {
  const { t } = useTranslation();
  const store = useHistoryStore();
  const status = useBackupStatus();
  const { exportNow } = useBackupActions();
  const [importMsg, setImportMsg] = useState('');

  const onExport = async () => {
    try {
      await exportNow();
      status.refresh();
    } catch (err) {
      setImportMsg(`${t('data.importFailed')}: ${(err as Error).message}`);
    }
  };

  const importJson = async (file: File) => {
    try {
      await store.importAll(await file.text());
      setImportMsg(t('data.imported'));
      // Import ≠ backup: do not update the backup timestamp, but refresh status to reflect the record count change.
      status.refresh();
    } catch (err) {
      setImportMsg(`${t('data.importFailed')}: ${(err as Error).message}`);
    }
  };

  return (
    <section className="data-wrap fade">
      <div className="data-head">
        <h1 className="page-title">{t('nav.data')}</h1>
        <DataStatus
          persistState={status.persistState}
          lastExportedAt={status.lastExportedAt}
          unbackedCount={status.unbackedCount}
        />
      </div>

      <PrivacyLine />

      <div className="data-actions">
        <label className="btn btn--secondary file-btn">
          <Icon icon={Download} size={17} />
          {t('data.import')}
          <input
            type="file"
            accept="application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importJson(f);
            }}
          />
        </label>
        <button type="button" className="btn btn--primary" onClick={() => void onExport()}>
          <Icon icon={Upload} size={17} />
          {t('data.export')}
        </button>
      </div>

      {importMsg ? (
        <p className="data-status" role="status">
          {importMsg}
        </p>
      ) : null}

      <AiAnalysisCard />
    </section>
  );
}
