import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import { getQuestionnaire } from '@/data/registry';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import i18n from '@/i18n';
import ReportPage from '@/pages/ReportPage';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';

// Real rasterisation requires a canvas engine that jsdom cannot provide; stub it with
// controllable success/failure to verify the export button state machine.
// Other export functions (canShareImageFiles / applyForcedLightPaper, etc.) keep their real implementations.
const { renderMock } = vi.hoisted(() => ({ renderMock: vi.fn() }));
vi.mock('@/report/image-card', async (importActual) => {
  const actual = await importActual<typeof import('@/report/image-card')>();
  return { ...actual, renderReportImageBlob: renderMock };
});

// Some child components call window.matchMedia on initialisation (not implemented in jsdom); stub to matches:false.
const realMatchMedia = window.matchMedia;
// The toolbar is rendered via portal into the App shell's #page-toolbar-root (see App.tsx / ReportPage.tsx).
// Tests only mount ReportPage, so this slot must be created manually; otherwise the toolbar
// (title + content toggles) will not render.
let toolbarRoot: HTMLDivElement;
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  toolbarRoot = document.createElement('div');
  toolbarRoot.id = 'page-toolbar-root';
  document.body.appendChild(toolbarRoot);
});
afterAll(() => {
  window.matchMedia = realMatchMedia;
  toolbarRoot.remove();
});

function renderReport(answers: Record<string, number>) {
  const router = createMemoryRouter(
    [
      { path: '/q/:id/report', element: <ReportPage /> },
      { path: '/q/:id', element: <div>intro</div> },
    ],
    {
      initialEntries: [
        {
          pathname: '/q/phq-9/report',
          state: { answers, completedAt: '2026-06-02T14:30:00.000Z' },
        },
      ],
    },
  );
  return render(
    <StorageProvider store={new InMemoryHistoryStore()} draftStore={new InMemoryDraftStore()}>
      <RouterProvider router={router} />
    </StorageProvider>,
  );
}

describe('ReportPage', () => {
  const q = getQuestionnaire('phq-9')!;
  const answers: Record<string, number> = {};
  q.items.forEach((it) => {
    answers[it.id] = 1;
  });

  // Default: background pre-generation succeeds (returns any Blob) to prevent unhandled
  // rejections from affecting unrelated test cases.
  beforeEach(() => {
    renderMock.mockReset();
    renderMock.mockResolvedValue(new Blob(['png'], { type: 'image/png' }));
  });

  it('renders toolbar and report; "item detail" toggle is off by default (all platforms)', () => {
    const { container } = renderReport(answers);
    expect(screen.getByText(i18n.t('report.preview'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: i18n.t('report.items') })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(container.querySelector('.report-items')).toBeNull();
  });

  it('checking the "item detail" toggle → report includes the detail section', async () => {
    const user = userEvent.setup();
    const { container } = renderReport(answers);
    expect(container.querySelector('.report-items')).toBeNull();
    await user.click(screen.getByRole('button', { name: i18n.t('report.items') }));
    expect(container.querySelector('.report-items')).not.toBeNull();
  });

  it('background pre-generation failure → "Save as image" button enters retryable error state (not stuck on "Preparing")', async () => {
    renderMock.mockReset();
    renderMock.mockRejectedValue(new Error('canvas blank'));
    renderReport(answers);
    // When background pre-generation fails on page entry, the button label should show the retryable error state, not stay on "Save as image" / "Preparing".
    const errored = await screen.findAllByRole('button', { name: i18n.t('report.imageError') });
    expect(errored.length).toBeGreaterThan(0);
  });
});
