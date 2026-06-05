import { ArrowLeft, Check, Download, Printer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import Icon from '@/components/Icon';
import { getQuestionnaire } from '@/data/registry';
import { useLocale } from '@/i18n/useLocale';
import {
  applyForcedLightPaper,
  canShareImageFiles,
  downloadImageFile,
  renderReportImageBlob,
  shareImageFile,
} from '@/report/image-card';
import PrintReport from '@/report/PrintReport';
import { buildReportModel } from '@/report/report-model';
import { useHistoryStore } from '@/storage/StorageProvider';
import type { ResultRecord } from '@/types/result';

export default function ReportPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const locale = useLocale();
  const { t } = useTranslation();
  const store = useHistoryStore();

  const q = getQuestionnaire(id);
  const state = location.state as {
    answers?: Record<string, number>;
    completedAt?: string;
  } | null;
  const answers = state?.answers;
  const completedAt = state?.completedAt ?? new Date().toISOString();

  const [records, setRecords] = useState<ResultRecord[]>([]);
  // Whether history records have finished loading from storage: until then, records is an
  // empty placeholder and the export image must not be pre-generated (doing so would rasterise
  // with an empty model on page entry, then redo it when records arrive — wasted work).
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  useEffect(() => {
    if (q)
      void store.byInstrument(q.id).then((rs) => {
        setRecords(rs);
        setRecordsLoaded(true);
      });
  }, [q, store]);

  // The toolbar is rendered via portal into #page-toolbar-root below the header (edge-to-edge sub-header).
  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setToolbarSlot(document.getElementById('page-toolbar-root'));
  }, []);

  // Defaults (consistent across platforms): trend enabled by default, item detail disabled by default.
  const [includeItems, setIncludeItems] = useState(false);
  const [includeTrend, setIncludeTrend] = useState(true);

  // Ref to the report paper root node: "Save as image" captures this live preview DOM.
  const reportRef = useRef<HTMLDivElement>(null);
  // Pre-generated export image cache: the model reference serves as a content version key
  // (toggle / locale / record changes swap the reference → the cached image is invalidated).
  const imageRef = useRef<{ model: ReturnType<typeof buildReportModel>; blob: Blob } | null>(null);
  // In-flight rasterisation deduplication: both the effect and a click could each trigger a
  // render; sharing one promise avoids redundant work.
  const inFlight = useRef<Promise<Blob> | null>(null);
  // Image not yet ready when the user taps share on mobile → button label changes to
  // "Preparing, please tap again"; reverts automatically once the image is ready.
  const [imagePreparing, setImagePreparing] = useState(false);
  // Rasterisation failure (e.g. canvas area limit / fonts not ready) → button enters a
  // retryable error state; does not get permanently stuck on "Preparing".
  const [imageError, setImageError] = useState(false);

  // PDF printing always uses the light theme: the on-screen report follows the app theme (dark
  // mode gives a dark paper), but @media print only forces white background — dark text on a
  // white background becomes unreadable. Temporarily switch the report paper to light (+ mirror
  // cvd) before printing and restore after; using beforeprint/afterprint covers both the
  // "Save as PDF" button and the browser Ctrl+P shortcut.
  useEffect(() => {
    let restore: (() => void) | null = null;
    const onBefore = () => {
      const node = reportRef.current;
      if (node) restore = applyForcedLightPaper(node);
    };
    const onAfter = () => {
      restore?.();
      restore = null;
    };
    window.addEventListener('beforeprint', onBefore);
    window.addEventListener('afterprint', onAfter);
    return () => {
      window.removeEventListener('beforeprint', onBefore);
      window.removeEventListener('afterprint', onAfter);
    };
  }, []);

  const trendRecords = useMemo(
    () => [...records].sort((a, b) => a.completedAt.localeCompare(b.completedAt)),
    [records],
  );
  const canTrend = records.length >= 2;

  const model = useMemo(
    () =>
      q && answers
        ? buildReportModel(
            q,
            records,
            { answers, completedAt },
            locale,
            { includeItems, includeTrend: includeTrend && canTrend },
            new Date().toISOString(),
          )
        : null,
    [q, answers, records, completedAt, locale, includeItems, includeTrend, canTrend],
  );

  // Rasterise and cache the export image for the current model, with two short-circuit layers:
  //  - Cache hit (same model reference) → return the existing Blob, zero work;
  //  - In-flight render already running → reuse that promise to avoid the effect and a click
  //    each triggering a separate rasterisation;
  //  - Otherwise start a new render: on success write the cache and clear the error state;
  //    on failure rethrow for the caller to handle.
  // Only clear inFlight when the promise is still the current one (model hasn't changed in the
  // meantime), preventing accidental clearing of a newer render.
  const renderAndCache = useCallback(
    (node: HTMLElement, m: NonNullable<typeof model>): Promise<Blob> => {
      if (imageRef.current?.model === m) return Promise.resolve(imageRef.current.blob);
      if (inFlight.current) return inFlight.current;
      let p: Promise<Blob>;
      p = renderReportImageBlob(node)
        .then((blob) => {
          imageRef.current = { model: m, blob };
          if (inFlight.current === p) inFlight.current = null;
          setImageError(false);
          return blob;
        })
        .catch((err) => {
          if (inFlight.current === p) inFlight.current = null;
          throw err;
        });
      inFlight.current = p;
      return p;
    },
    [],
  );

  // Pre-generate the export image: when the page is entered or report content changes (model
  // reference changes), pre-compute and cache the PNG Blob in the background so that clicking
  // "Save as image" can share zero-wait inside the user gesture — iOS navigator.share requires
  // a transient user activation and cannot be called after awaiting rasterisation (doing so
  // throws NotAllowedError, perceived as "share did nothing; fell back to download").
  // Only start after history records have finished loading to avoid a wasted rasterisation
  // with an empty model (see recordsLoaded).
  useEffect(() => {
    const node = reportRef.current;
    if (!node || !model || !recordsLoaded) return;
    let cancelled = false;
    // Wait one frame to ensure the DOM reflects the latest model before rasterising.
    const raf = requestAnimationFrame(() => {
      void renderAndCache(node, model)
        .then(() => {
          if (!cancelled) setImagePreparing(false); // ready → restore button label (if it was showing "Preparing")
        })
        .catch(() => {
          if (!cancelled) {
            setImagePreparing(false);
            setImageError(true); // render failed → error state; user can retry; does not stay stuck on "Preparing"
          }
        });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      imageRef.current = null; // content changed; cached image is stale, will be re-computed
      inFlight.current = null;
    };
  }, [model, recordsLoaded, renderAndCache]);

  if (!q || !answers) return <Navigate to={`/q/${id}`} replace />;
  if (!model) return null;

  const trendOn = includeTrend && canTrend;

  const filename = `${q.abbr}-${model.completedAt.slice(0, 10)}.png`;

  // "Save as image": mobile uses the system share sheet (iOS can save to camera roll); desktop uses file download.
  const onSaveImage = () => {
    const node = reportRef.current;
    if (!node) return;
    const cached = imageRef.current?.model === model ? imageRef.current : null;

    // Desktop / file sharing not supported: download directly (download does not require a user gesture; can rasterise on demand).
    if (!canShareImageFiles()) {
      if (cached) {
        downloadImageFile(cached.blob, filename);
        return;
      }
      setImagePreparing(true);
      setImageError(false);
      // Rasterise now and download; on failure → retryable error state (missing catch would
      // cause unhandledrejection and leave the click with no feedback).
      renderAndCache(node, model)
        .then((blob) => {
          setImagePreparing(false);
          downloadImageFile(blob, filename);
        })
        .catch(() => {
          setImagePreparing(false);
          setImageError(true);
        });
      return;
    }

    // Mobile share: must call share inside the user gesture using the pre-generated Blob
    // (rasterising on-demand here would lose the gesture → NotAllowedError).
    if (cached) {
      setImagePreparing(false);
      setImageError(false);
      // Do not await: let onClick return synchronously to preserve the gesture; if sharing fails
      // (non-abort) fall back to download to ensure the user gets the file.
      shareImageFile(cached.blob, filename).catch(() => downloadImageFile(cached.blob, filename));
      return;
    }
    // Pre-generation not yet complete (just entered page / just toggled a switch / previous
    // render failed) → show "Preparing, please tap again" and proactively start rendering so
    // the second tap reliably hits the cache; on failure enter the retryable error state, not
    // a permanently stuck "Preparing".
    setImagePreparing(true);
    setImageError(false);
    renderAndCache(node, model)
      .then(() => setImagePreparing(false))
      .catch(() => {
        setImagePreparing(false);
        setImageError(true);
      });
  };

  // The same two action buttons are reused in both the toolbar and the mobile bottom bar.
  const actionButtons = (
    <>
      <button type="button" className="btn btn--secondary" onClick={() => window.print()}>
        <Icon icon={Printer} size={17} />
        {t('report.print')}
      </button>
      <button type="button" className="btn btn--primary" onClick={onSaveImage}>
        <Icon icon={Download} size={17} />
        {imageError
          ? t('report.imageError')
          : imagePreparing
            ? t('report.imagePreparing')
            : t('report.saveImage')}
      </button>
    </>
  );

  // Two-row sub-header: row 1 has Back (left) · Title (centre) · Export actions (right);
  // row 2 is full-width "Report contents" options (two independent, non-exclusive toggles) — both rows live in the persistent sticky bar.
  const toolbar = (
    <div className="report-toolbar no-print">
      <div className="report-toolbar-inner">
        <button type="button" className="back-link" onClick={() => navigate(-1)}>
          <Icon icon={ArrowLeft} size={16} />
          {t('report.back')}
        </button>
        <span className="tb-title">{t('report.preview')}</span>
        <div className="tb-actions">{actionButtons}</div>
        <div className="report-toolbar-options" role="group" aria-label={t('report.contents')}>
          <span className="ng-eyebrow">{t('report.contents')}</span>
          <button
            type="button"
            className="opt-check"
            aria-pressed={trendOn}
            disabled={!canTrend}
            onClick={() => setIncludeTrend((v) => !v)}
          >
            <span className="box">
              <Icon icon={Check} size={12} strokeWidth={3} />
            </span>
            {t('report.trend')}
          </button>
          <button
            type="button"
            className="opt-check"
            aria-pressed={includeItems}
            onClick={() => setIncludeItems((v) => !v)}
          >
            <span className="box">
              <Icon icon={Check} size={12} strokeWidth={3} />
            </span>
            {t('report.items')}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {toolbarSlot ? createPortal(toolbar, toolbarSlot) : null}

      <section className="report-view fade">
        <PrintReport q={q} model={model} trendRecords={trendRecords} ref={reportRef} />
      </section>

      <div className="report-actionbar no-print">{actionButtons}</div>
    </>
  );
}
