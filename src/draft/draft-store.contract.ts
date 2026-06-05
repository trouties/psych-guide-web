import { describe, expect, it } from 'vitest';
import type { Draft } from '@/draft/draft';
import type { DraftStore } from '@/draft/draft-store';

function draft(over: Partial<Draft> = {}): Draft {
  return {
    instrumentId: over.instrumentId ?? 'gad-7',
    instrumentVersion: over.instrumentVersion ?? '1.0',
    answers: over.answers ?? { gad1: 1 },
    startedAt: over.startedAt ?? '2026-06-02T08:00:00.000Z',
    lastSavedAt: over.lastSavedAt ?? '2026-06-02T10:00:00.000Z',
  };
}

/** Runs the full contract suite against a DraftStore implementation. `makeStore` returns a fresh empty instance each time. */
export function runDraftStoreContract(name: string, makeStore: () => DraftStore): void {
  describe(`DraftStore contract: ${name}`, () => {
    it('get returns the saved draft', async () => {
      const s = makeStore();
      await s.save(draft({ answers: { gad1: 2, gad2: 1 } }));
      const got = await s.get('gad-7');
      expect(got?.answers).toEqual({ gad1: 2, gad2: 1 });
    });

    it('get for a non-existent instrument → undefined', async () => {
      const s = makeStore();
      expect(await s.get('nope')).toBeUndefined();
    });

    it('saving the same instrument again → overwrites (at most one draft per instrument)', async () => {
      const s = makeStore();
      await s.save(draft({ answers: { gad1: 1 } }));
      await s.save(draft({ answers: { gad1: 3, gad2: 3 } }));
      expect((await s.get('gad-7'))?.answers).toEqual({ gad1: 3, gad2: 3 });
      expect(await s.list()).toHaveLength(1);
    });

    it('different instruments do not affect each other', async () => {
      const s = makeStore();
      await s.save(draft({ instrumentId: 'gad-7' }));
      await s.save(draft({ instrumentId: 'phq-9' }));
      const ids = (await s.list()).map((d) => d.instrumentId).sort();
      expect(ids).toEqual(['gad-7', 'phq-9']);
    });

    it('get returns undefined after delete', async () => {
      const s = makeStore();
      await s.save(draft());
      await s.delete('gad-7');
      expect(await s.get('gad-7')).toBeUndefined();
    });

    it('deleting a non-existent instrument does not throw', async () => {
      const s = makeStore();
      await expect(s.delete('nope')).resolves.toBeUndefined();
    });

    it('list returns an empty array on an empty store', async () => {
      const s = makeStore();
      expect(await s.list()).toEqual([]);
    });
  });
}
