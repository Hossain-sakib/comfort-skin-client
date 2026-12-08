import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import Storefront from './features/storefront/Storefront';
import './styles.css';

const Admin = lazy(() => import('./features/admin/Admin'));

const element = document.getElementById('root');
if (!element) throw new Error('Missing root element.');

createRoot(element).render(
  <BrowserRouter>
    <Routes>
      <Route path="/admin/*" element={
        <Suspense fallback={<main role="status" className="mx-auto max-w-md px-4 py-12 text-neutral-700">Loading staff workspace…</main>}>
          <Admin />
        </Suspense>
      } />
      <Route path="/*" element={<Storefront />} />
    </Routes>
  </BrowserRouter>,
);
