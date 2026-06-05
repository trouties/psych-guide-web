import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { questionnaires } from '@/data/registry';

// docs/scales/catalog.yaml is the single source of truth for scale selection and licensing.
// This test ensures it does not drift from the questionnaires actually loaded at runtime (registry):
// the set of ids with status: live in the catalog must exactly equal the set in the registry.
//
// Zero dependencies: the project has no YAML parser installed, and only id + top-level status
// are needed here, so a minimal line-scan is used.
// Parsing assumptions (consistent with catalog.yaml indentation conventions):
//   - List items start with `  - id: <id>` (2 spaces + "- id:");
//   - Entry-level fields are indented 4 spaces, so top-level status is `    status: <status>`;
//   - Inline status under translation (`status: ok` etc.) has a locale key prefix and deeper
//     indentation, so it will not be falsely matched.
// vitest root is the project root, so cwd is used for resolution (matches `pnpm test:run` in CI).
const CATALOG_PATH = resolve(process.cwd(), 'docs/scales/catalog.yaml');

interface CatalogEntry {
  id: string;
  status: string;
}

function parseCatalog(): CatalogEntry[] {
  const text = readFileSync(CATALOG_PATH, 'utf-8');
  const entries: CatalogEntry[] = [];
  let current: CatalogEntry | null = null;
  for (const line of text.split('\n')) {
    const idMatch = line.match(/^ {2}- id:\s*(\S+)/);
    if (idMatch) {
      current = { id: idMatch[1]!, status: '' };
      entries.push(current);
      continue;
    }
    const statusMatch = line.match(/^ {4}status:\s*(\S+)/);
    if (statusMatch && current && current.status === '') {
      current.status = statusMatch[1]!;
    }
  }
  return entries;
}

describe('catalog.yaml ↔ registry consistency', () => {
  const entries = parseCatalog();

  it('successfully parses scale entries (guards against silent parser failure)', () => {
    expect(entries.length).toBeGreaterThanOrEqual(questionnaires.length);
    expect(entries.every((e) => e.status !== '')).toBe(true);
  });

  it('no duplicate ids in catalog', () => {
    const ids = entries.map((e) => e.id);
    expect(ids).toEqual([...new Set(ids)]);
  });

  it('status values are valid', () => {
    const allowed = new Set(['live', 'planned', 'considering']);
    const bad = entries.filter((e) => !allowed.has(e.status)).map((e) => `${e.id}:${e.status}`);
    expect(bad).toEqual([]);
  });

  it('set of status:live ids === set of scales actually loaded by registry', () => {
    const liveIds = entries
      .filter((e) => e.status === 'live')
      .map((e) => e.id)
      .sort();
    const registryIds = questionnaires.map((q) => q.id).sort();
    expect(liveIds).toEqual(registryIds);
  });
});
