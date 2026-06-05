import type { ResultRecord, Scores } from '@/types/result';

/** Abstract history store. Default (Dexie/IndexedDB) and test (InMemory) implementations are provided via dependency injection. */
export interface HistoryStore {
  save(record: ResultRecord): Promise<void>;
  list(): Promise<ResultRecord[]>;
  byInstrument(instrumentId: string): Promise<ResultRecord[]>;
  delete(id: string): Promise<void>;
  exportAll(): Promise<string>;
  importAll(json: string): Promise<void>;
}

/** Export/import envelope with a schema version for forward compatibility. */
export interface HistoryExport {
  schemaVersion: number;
  exportedAt: string;
  records: ResultRecord[];
}

export const HISTORY_SCHEMA_VERSION = 1;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Dictionary where every value is a finite number (keys are arbitrary strings). */
function isNumberRecord(v: unknown): v is Record<string, number> {
  return isObject(v) && Object.values(v).every((n) => typeof n === 'number' && Number.isFinite(n));
}

/** Dictionary where every value is a string. */
function isStringRecord(v: unknown): v is Record<string, string> {
  return isObject(v) && Object.values(v).every((s) => typeof s === 'string');
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

/** Validates and sanitises a single record, keeping only known fields (optional fields omitted when absent). */
function parseRecord(v: unknown, i: number): ResultRecord {
  const where = `records[${i}]`;
  if (!isObject(v)) throw new Error(`importAll: ${where} is not an object`);
  if (!isNonEmptyString(v.id)) throw new Error(`importAll: ${where}.id is invalid`);
  if (!isNonEmptyString(v.instrumentId))
    throw new Error(`importAll: ${where}.instrumentId is invalid`);
  if (!isNonEmptyString(v.instrumentVersion))
    throw new Error(`importAll: ${where}.instrumentVersion is invalid`);
  if (!isNonEmptyString(v.completedAt))
    throw new Error(`importAll: ${where}.completedAt is invalid`);
  if (!isNumberRecord(v.answers)) throw new Error(`importAll: ${where}.answers is invalid`);
  if (!isStringRecord(v.interpretation))
    throw new Error(`importAll: ${where}.interpretation is invalid`);
  if (!isObject(v.scores)) throw new Error(`importAll: ${where}.scores is invalid`);
  if (!isNumberRecord(v.scores.subscaleScores))
    throw new Error(`importAll: ${where}.scores.subscaleScores is invalid`);
  if (v.scores.totalScore !== undefined && typeof v.scores.totalScore !== 'number')
    throw new Error(`importAll: ${where}.scores.totalScore is invalid`);
  if (v.scores.indexScores !== undefined && !isNumberRecord(v.scores.indexScores))
    throw new Error(`importAll: ${where}.scores.indexScores is invalid`);

  const scores: Scores = { subscaleScores: v.scores.subscaleScores };
  if (typeof v.scores.totalScore === 'number') scores.totalScore = v.scores.totalScore;
  if (v.scores.indexScores !== undefined) scores.indexScores = v.scores.indexScores;

  return {
    id: v.id,
    instrumentId: v.instrumentId,
    instrumentVersion: v.instrumentVersion,
    completedAt: v.completedAt,
    answers: v.answers,
    scores,
    interpretation: v.interpretation,
  };
}

/**
 * Parses and validates an imported history-export JSON envelope. Malformed input
 * always throws an Error rather than corrupting the store. Returns a sanitised
 * envelope (records validated one-by-one, containing only known fields).
 * Shared by both HistoryStore implementations' importAll methods.
 */
export function parseHistoryExport(json: string): HistoryExport {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error('importAll: JSON parse failed');
  }
  if (!isObject(raw)) throw new Error('importAll: top-level structure is invalid');
  if (raw.schemaVersion !== HISTORY_SCHEMA_VERSION)
    throw new Error(`importAll: incompatible schemaVersion ${raw.schemaVersion}`);
  if (!Array.isArray(raw.records)) throw new Error('importAll: records must be an array');

  const records = raw.records.map((r, i) => parseRecord(r, i));
  return {
    schemaVersion: HISTORY_SCHEMA_VERSION,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    records,
  };
}
