import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import App from '@/App';
import AnswerPage from '@/pages/AnswerPage';
import DataPage from '@/pages/DataPage';
import GuidePage from '@/pages/GuidePage';
import HistoryPage from '@/pages/HistoryPage';
import LibraryPage from '@/pages/LibraryPage';
import NotFoundPage from '@/pages/NotFoundPage';
import ResultPage from '@/pages/ResultPage';
import ScaleIntroPage from '@/pages/ScaleIntroPage';

// ReportPage has a heavy dependency on modern-screenshot (export screenshot), used only at /q/:id/report.
// Route-level lazy splits ReportPage and its dependencies into an on-demand chunk, keeping them out of the initial bundle.
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <LibraryPage /> },
      { path: 'guide', element: <GuidePage /> },
      { path: 'guide/:nodeId', element: <GuidePage /> },
      { path: 'q/:id', element: <ScaleIntroPage /> },
      { path: 'q/:id/answer', element: <AnswerPage /> },
      { path: 'q/:id/result', element: <ResultPage /> },
      {
        path: 'q/:id/report',
        lazy: () => import('@/pages/ReportPage').then((m) => ({ Component: m.default })),
      },
      { path: 'history', element: <HistoryPage /> },
      { path: 'data', element: <DataPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
