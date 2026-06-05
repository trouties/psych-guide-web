import { describe, expect, it } from 'vitest';
import {
  type BackupMeta,
  daysSinceLastExport,
  emptyBackupMeta,
  NEW_RECORDS_THRESHOLD,
  nextSnoozeUntil,
  SNOOZE_DAYS,
  STALE_DAYS,
  shouldRemindBackup,
  unbackedCount,
} from '@/backup/backup';

const DAY = 24 * 60 * 60 * 1000;
const now = Date.parse('2026-06-02T10:00:00.000Z');

function meta(over: Partial<BackupMeta> = {}): BackupMeta {
  return { ...emptyBackupMeta(), ...over };
}

describe('emptyBackupMeta', () => {
  it('returns the default empty metadata', () => {
    expect(emptyBackupMeta()).toEqual({
      lastExportedAt: null,
      recordCountAtLastExport: 0,
      snoozeUntil: null,
      persistRequested: false,
    });
  });
});

describe('unbackedCount', () => {
  it('never exported → equals current record count', () => {
    expect(unbackedCount(7, meta())).toBe(7);
  });
  it('previously exported → current minus baseline', () => {
    const m = meta({ lastExportedAt: '2026-06-01T00:00:00.000Z', recordCountAtLastExport: 4 });
    expect(unbackedCount(7, m)).toBe(3);
  });
  it('deleted records produce negative diff → clamped to 0', () => {
    const m = meta({ lastExportedAt: '2026-06-01T00:00:00.000Z', recordCountAtLastExport: 9 });
    expect(unbackedCount(2, m)).toBe(0);
  });
});

describe('shouldRemindBackup', () => {
  it('no records → no reminder', () => {
    expect(shouldRemindBackup(0, meta(), now)).toBe(false);
  });
  it('never exported and record count < threshold → no reminder', () => {
    expect(shouldRemindBackup(NEW_RECORDS_THRESHOLD - 1, meta(), now)).toBe(false);
  });
  it('never exported and record count ≥ threshold → remind', () => {
    expect(shouldRemindBackup(NEW_RECORDS_THRESHOLD, meta(), now)).toBe(true);
  });
  it('previously exported and new records ≥ threshold → remind', () => {
    const m = meta({ lastExportedAt: '2026-06-02T09:00:00.000Z', recordCountAtLastExport: 1 });
    expect(shouldRemindBackup(1 + NEW_RECORDS_THRESHOLD, m, now)).toBe(true);
  });
  it('previously exported, new records below threshold, but ≥ STALE_DAYS elapsed and new records exist → remind', () => {
    const stale = new Date(now - (STALE_DAYS + 1) * DAY).toISOString();
    const m = meta({ lastExportedAt: stale, recordCountAtLastExport: 1 });
    expect(shouldRemindBackup(2, m, now)).toBe(true);
  });
  it('previously exported, new records below threshold, not yet STALE_DAYS → no reminder', () => {
    const recent = new Date(now - 1 * DAY).toISOString();
    const m = meta({ lastExportedAt: recent, recordCountAtLastExport: 1 });
    expect(shouldRemindBackup(2, m, now)).toBe(false);
  });
  it('snooze not expired → no reminder even if conditions are met', () => {
    const m = meta({ snoozeUntil: new Date(now + DAY).toISOString() });
    expect(shouldRemindBackup(NEW_RECORDS_THRESHOLD, m, now)).toBe(false);
  });
  it('snooze expired and conditions met → remind again', () => {
    const m = meta({ snoozeUntil: new Date(now - DAY).toISOString() });
    expect(shouldRemindBackup(NEW_RECORDS_THRESHOLD, m, now)).toBe(true);
  });
});

describe('nextSnoozeUntil', () => {
  it('returns ISO string of now + SNOOZE_DAYS', () => {
    expect(nextSnoozeUntil(now)).toBe(new Date(now + SNOOZE_DAYS * DAY).toISOString());
  });
});

describe('daysSinceLastExport', () => {
  it('never exported → null', () => {
    expect(daysSinceLastExport(meta(), now)).toBeNull();
  });
  it('returns the integer number of days', () => {
    const m = meta({ lastExportedAt: new Date(now - 3 * DAY).toISOString() });
    expect(daysSinceLastExport(m, now)).toBe(3);
  });
  it('timestamp in the future (clock skew) → clamped to 0', () => {
    const m = meta({ lastExportedAt: new Date(now + 5 * DAY).toISOString() });
    expect(daysSinceLastExport(m, now)).toBe(0);
  });
});
