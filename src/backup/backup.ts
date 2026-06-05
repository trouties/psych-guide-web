/**
 * Backup metadata (singleton). Records the last export time and record-count baseline,
 * snooze deadline, and whether persist() has been requested. Not included in JSON export —
 * this is state about the backup itself.
 */
export interface BackupMeta {
  lastExportedAt: string | null; // ISO; import does NOT update this
  recordCountAtLastExport: number; // record-count baseline at the time of export
  snoozeUntil: string | null; // ISO; set to now + SNOOZE_DAYS when the user snoozes
  persistRequested: boolean; // persist() has been requested (avoids repeated permission prompts)
}

/** Remind when this many new records have been added since the last backup. Adjustable constant. */
export const NEW_RECORDS_THRESHOLD = 5;
/** Remind when this many days have passed since the last backup and new records exist. Adjustable constant. */
export const STALE_DAYS = 30;
/** Number of days to silence the reminder after the user snoozes. Adjustable constant. */
export const SNOOZE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export function emptyBackupMeta(): BackupMeta {
  return {
    lastExportedAt: null,
    recordCountAtLastExport: 0,
    snoozeUntil: null,
    persistRequested: false,
  };
}

/** Number of records not yet backed up since the last export (never exported = all records; clamped to 0 when records were deleted). */
export function unbackedCount(currentCount: number, meta: BackupMeta): number {
  if (meta.lastExportedAt === null) return currentCount;
  return Math.max(0, currentCount - meta.recordCountAtLastExport);
}

/**
 * Whether to show the backup reminder banner on the history page.
 * Reminds when any of the following is true, but never during a snooze period or when there are no records:
 *  - Never exported and total record count ≥ NEW_RECORDS_THRESHOLD;
 *  - Exported before and new records ≥ NEW_RECORDS_THRESHOLD;
 *  - Exported before, days since last export ≥ STALE_DAYS, and there are new records.
 */
export function shouldRemindBackup(currentCount: number, meta: BackupMeta, now: number): boolean {
  if (currentCount === 0) return false;
  if (meta.snoozeUntil !== null && now < Date.parse(meta.snoozeUntil)) return false;
  const unbacked = unbackedCount(currentCount, meta);
  if (meta.lastExportedAt === null) return unbacked >= NEW_RECORDS_THRESHOLD;
  if (unbacked >= NEW_RECORDS_THRESHOLD) return true;
  const days = (now - Date.parse(meta.lastExportedAt)) / DAY_MS;
  return days >= STALE_DAYS && unbacked > 0;
}

export function nextSnoozeUntil(now: number): string {
  return new Date(now + SNOOZE_DAYS * DAY_MS).toISOString();
}

/** Integer number of days since the last export; returns null if never exported (used for display on the data page). */
export function daysSinceLastExport(meta: BackupMeta, now: number): number | null {
  if (meta.lastExportedAt === null) return null;
  return Math.max(0, Math.floor((now - Date.parse(meta.lastExportedAt)) / DAY_MS));
}
