import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import '@/styles/fonts';
import '@/styles/tokens.css';
import '@/styles/kit.css';
import '@/styles/new-modules.css';
import '@/styles/print.css';
import '@/i18n';
import { router } from '@/router';
import { StorageProvider } from '@/storage/StorageProvider';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <StorageProvider>
      <RouterProvider router={router} />
    </StorageProvider>
  </StrictMode>,
);
