import { describe, expect, it } from 'vitest';
import {
  HISTORY_SCHEMA_VERSION,
  type HistoryExport,
  type HistoryStore,
} from '@/storage/history-store';
import type { ResultRecord } from '@/types/result';

function rec(over: Partial<ResultRecord> = {}): ResultRecord {
  return {
    id: over.id ?? 'r1',
    instrumentId: over.instrumentId ?? 'phq-9',
    instrumentVersion: over.instrumentVersion ?? '1.0',
    completedAt: over.completedAt ?? '2026-05-30T10:00:00.000Z',
    answers: over.answers ?? { phq1: 1 },
    scores: over.scores ?? { subscaleScores: { depression: 1 }, totalScore: 1 },
    interpretation: over.interpretation ?? { total: 'minimal', depression: 'minimal' },
  };
}

/** Runs the full contract suite against a HistoryStore implementation. `makeStore` returns a fresh empty instance each time. */
export function runHistoryStoreContract(name: string, makeStore: () => HistoryStore): void {
  describe(`HistoryStore contract: ${name}`, () => {
    it('saved record is visible in list', async () => {
      const s = makeStore();
      await s.save(rec({ id: 'a' }));
      const all = await s.list();
      expect(all.map((r) => r.id)).toContain('a');
    });

    it('list returns records sorted by completedAt descending (newest first)', async () => {
      const s = makeStore();
      await s.save(rec({ id: 'old', completedAt: '2026-01-01T00:00:00.000Z' }));
      await s.save(rec({ id: 'new', completedAt: '2026-05-01T00:00:00.000Z' }));
      const all = await s.list();
      expect(all.map((r) => r.id)).toEqual(['new', 'old']);
    });

    it('byInstrument returns only records for that instrument', async () => {
      const s = makeStore();
      await s.save(rec({ id: 'p', instrumentId: 'phq-9' }));
      await s.save(rec({ id: 'g', instrumentId: 'gad-7' }));
      const phq = await s.byInstrument('phq-9');
      expect(phq.map((r) => r.id)).toEqual(['p']);
    });

    it('deleted record is no longer visible in list', async () => {
      const s = makeStore();
      await s.save(rec({ id: 'x' }));
      await s.delete('x');
      expect((await s.list()).map((r) => r.id)).not.toContain('x');
    });

    it('exportAll produces a versioned envelope', async () => {
      const s = makeStore();
      await s.save(rec({ id: 'a' }));
      const env = JSON.parse(await s.exportAll()) as HistoryExport;
      expect(env.schemaVersion).toBe(HISTORY_SCHEMA_VERSION);
      expect(env.records.map((r) => r.id)).toEqual(['a']);
      expect(typeof env.exportedAt).toBe('string');
    });

    it('importAll merges records', async () => {
      const s = makeStore();
      const env: HistoryExport = {
        schemaVersion: HISTORY_SCHEMA_VERSION,
        exportedAt: '2026-05-30T00:00:00.000Z',
        records: [rec({ id: 'imp' })],
      };
      await s.importAll(JSON.stringify(env));
      expect((await s.list()).map((r) => r.id)).toContain('imp');
    });

    it('importAll throws on mismatched schemaVersion', async () => {
      const s = makeStore();
      const bad = JSON.stringify({ schemaVersion: 999, exportedAt: '', records: [] });
      await expect(s.importAll(bad)).rejects.toThrow(/schemaVersion/);
    });

    it('importAll rejects bad JSON without writing to the store', async () => {
      const s = makeStore();
      await s.save(rec({ id: 'keep' }));
      await expect(s.importAll('{ not json')).rejects.toThrow();
      expect((await s.list()).map((r) => r.id)).toEqual(['keep']);
    });

    it('importAll rejects non-array records', async () => {
      const s = makeStore();
      const bad = JSON.stringify({ schemaVersion: HISTORY_SCHEMA_VERSION, records: {} });
      await expect(s.importAll(bad)).rejects.toThrow(/records/);
    });

    it('importAll rejects records with missing or wrong-typed fields and writes nothing', async () => {
      const s = makeStore();
      await s.save(rec({ id: 'keep' }));
      const bad = JSON.stringify({
        schemaVersion: HISTORY_SCHEMA_VERSION,
        records: [rec({ id: 'good' }), { id: 'broken' }],
      });
      await expect(s.importAll(bad)).rejects.toThrow();
      // Validation completes entirely before any write, so even the valid 'good' record must not be partially written.
      const ids = (await s.list()).map((r) => r.id);
      expect(ids).toContain('keep');
      expect(ids).not.toContain('good');
      expect(ids).not.toContain('broken');
    });
  });
}
