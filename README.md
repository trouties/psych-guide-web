# psych-guide

A **local-first, privacy-first, offline-capable PWA** — built as a clean, well-tested
reference for data-driven single-page apps that keep all user data on the device.

The concrete application is a bilingual (English / 简体中文) mental-health
self-assessment tool, but the parts worth reading are general: a pure scoring core, a
storage layer behind a contract-tested adapter, a data-driven content model with
enforced invariants, first-class i18n, and accessibility baked in from the start.

> **Live reference deployment:** <https://psych-guide.com> — the polished build with its
> own branding. This repository is the open-source engineering core; it ships a neutral
> baseline theme and the public-domain / freely redistributable instruments only.

English · [中文 README](README.zh-CN.md)

---

## Why this repo might be useful to you

Most of the value is in the **boundaries**, not the UI. If you are building any kind of
offline, on-device data app, these patterns transfer directly:

| Concern | Where | What's interesting |
| --- | --- | --- |
| **Pure domain logic** | [`src/scoring/score.ts`](src/scoring/score.ts) | Scoring is a pure function of `(data, answers)` — no React, no storage, no i18n. Easy to test, easy to reason about. |
| **Swappable persistence** | [`src/storage/`](src/storage/) | A `HistoryStore` interface with two implementations (in-memory + IndexedDB/Dexie), both verified by the **same contract test**. Swap the backend without touching the UI. |
| **Same pattern, reused** | [`src/draft/`](src/draft/), [`src/backup/`](src/backup/) | The interface + contract + two-implementations pattern again, for autosave drafts and local backups. |
| **Data-driven content** | [`src/data/`](src/data/) | Content is plain data files auto-discovered via `import.meta.glob`, guarded by a [validator](src/data/validate.ts) that enforces structural invariants at test time. |
| **Pure document export** | [`src/ai-export/`](src/ai-export/) | History → a self-contained Markdown document via a pure builder. Nothing is ever sent anywhere; the user hands the file off themselves. |
| **Accessibility as a layer** | [`src/a11y/`](src/a11y/), [`src/styles/tokens.css`](src/styles/tokens.css) | Color-vision and structural-cue modes toggle at the CSS-variable layer; components stay unaware. A test guards the contrast ramp's monotonicity. |
| **First-class i18n** | [`src/i18n/`](src/i18n/), [`src/locales/`](src/locales/) | Bilingual from the ground up, including provenance metadata for translated content. |

The user-facing flow (routes in [`src/router.tsx`](src/router.tsx)):
library → intro → answer → `score()` → result → saved locally; history and data pages
handle browsing, import/export, and the offline document hand-off.

## Highlights

- **Nothing leaves the device.** Assessment data lives only in the browser (IndexedDB).
  No accounts, no analytics, no telemetry, no network calls with user data.
- **Offline-first PWA.** Installable, works without a connection after first load.
- **Local-only history & trends**, with import/export you control.
- **Bilingual** UI (English / 简体中文) and content.
- **Tested.** Unit tests, contract tests for the storage layer, data-invariant checks,
  and scoring snapshots — run as CI gates.

## Tech stack

React 19 · TypeScript · Vite · vite-plugin-pwa · Dexie (IndexedDB) · i18next ·
React Router · Biome (lint/format) · Vitest (unit + contract tests + coverage).

## Getting started

Requires Node ≥ 22.12 (see `.nvmrc`) and pnpm (`corepack enable pnpm`).

```bash
pnpm install      # install dependencies
pnpm dev          # dev server at http://localhost:5173
pnpm test         # Vitest (watch)
pnpm test:run     # Vitest (single run)
pnpm typecheck    # TypeScript
pnpm check        # Biome lint + format check
pnpm build        # production build (with PWA) → dist/
pnpm preview      # preview the build (verify offline)
pnpm verify       # full CI pipeline: audit → biome → typecheck → coverage → build
```

## Project structure

```
src/
  scoring/      Pure scoring engine (no framework deps)
  data/         Questionnaire data files + validation + registry + guide tree
  storage/      HistoryStore interface, in-memory + Dexie impls, contract test
  draft/        Autosave draft store (interface + contract + two impls)
  backup/       Local backup/persistence (same pattern)
  ai-export/    Pure builder: history → self-contained Markdown
  i18n/         i18next setup + translation provenance
  a11y/         Color-vision / structural-cue preference hooks
  design/       Severity color math, layout helpers (pure)
  components/   Presentational + interactive UI
  pages/        Routed pages
  styles/       Design tokens + component CSS
docs/scales/    catalog.yaml — single source of truth for instrument provenance
```

## Content model (adding a questionnaire)

Content is data, not code paths:

1. Drop a default-export data file in
   [`src/data/questionnaires/`](src/data/questionnaires/) — it is auto-registered via
   `import.meta.glob`.
2. Register its display order in [`registry.ts`](src/data/registry.ts).
3. Satisfy the invariants in [`validate.ts`](src/data/validate.ts) (bands cover the
   reachable range, contiguous, non-overlapping, etc.).
4. Record provenance in [`docs/scales/catalog.yaml`](docs/scales/catalog.yaml).

`pnpm test:run` then checks the catalog against the runtime, band invariants, and
scoring snapshots.

## Data & licensing

The MIT [`LICENSE`](LICENSE) covers the **source code**. It does **not** cover the
clinical questionnaire item text under
[`src/data/questionnaires/`](src/data/questionnaires/) — each instrument remains under
its own author's / publisher's terms. This repository deliberately includes **only
public-domain or freely redistributable (non-commercial) instruments**; provenance and
licensing for each is recorded in
[`docs/scales/catalog.yaml`](docs/scales/catalog.yaml). If you fork or redistribute,
review those terms per instrument.

## Disclaimer

This is a self-screening and educational tool. It is **not a medical device, does not
provide a diagnosis, and does not replace professional assessment or treatment.** If you
are struggling, talk to a clinician; in a crisis, contact your local emergency services
or a crisis line.

## Contributing

Issues and PRs are welcome. Commit messages follow
`<type>(<scope>): <subject>` (`feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert`).
Please run `pnpm verify` before opening a PR.

## License

Code: [MIT](LICENSE). Instrument content: see **Data & licensing** above.
