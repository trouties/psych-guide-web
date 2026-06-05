import { matchPath, Outlet, useLocation } from 'react-router-dom';
import Header from '@/components/Header';
import UpdatePrompt from '@/components/UpdatePrompt';
import WelcomeDialog from '@/components/WelcomeDialog';
import { useFirstVisit } from '@/hooks/useFirstVisit';

/** localStorage key for the first-visit flag (prefixed pg-, consistent with pg-ai-consent / pg-guide:* convention). */
export const WELCOME_SEEN_KEY = 'pg-welcome-seen';
/** Welcome dialog content version. Bumping it re-shows the dialog to all users; leaving it unchanged means it never re-shows. */
export const WELCOME_VERSION = '1';

export default function App() {
  const [shouldShow, dismiss] = useFirstVisit(WELCOME_SEEN_KEY, WELCOME_VERSION);
  const { pathname } = useLocation();
  // If the first visit lands on the answer page, do not show or record the flag: show it once after leaving the answer page,
  // ensuring users eventually see it without interrupting their session.
  const onAnswerPage = matchPath('/q/:id/answer', pathname) != null;

  return (
    <div className="shell">
      {/* Sticky top stack: header + sub-header slot are sticky as a unit (.topbar-stack).
          The toolbar naturally sits below the header and is pinned with it, no header height
          measurement needed — works at any width / with bilingual line wraps (see kit.css). */}
      <div className="topbar-stack">
        <Header />
        {/* Sub-header layout slot: full-width toolbar (e.g. report page) is portaled here; zero height when empty, no impact on other pages. */}
        <div id="page-toolbar-root" />
      </div>
      <main className="main">
        <Outlet />
      </main>
      <UpdatePrompt />
      <WelcomeDialog open={shouldShow && !onAnswerPage} onClose={dismiss} />
    </div>
  );
}
