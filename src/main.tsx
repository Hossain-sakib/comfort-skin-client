import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/montserrat';
import { FeedbackProvider } from './components/ActionFeedback';
import { Preloader } from './components/Preloader';
import './styles.css';

const Admin = lazy(() => import('./features/admin/Admin'));
const Storefront = lazy(() => import('./features/storefront/Storefront'));

const element = document.getElementById('root');
if (!element) throw new Error('Missing root element.');

createRoot(element).render(
  <BrowserRouter>
    <FeedbackProvider>
    <Routes>
      <Route path="/admin/*" element={
        <Suspense fallback={<main className="mx-auto max-w-md px-4 py-12"><Preloader label="Loading staff workspace…" /></main>}>
          <Admin />
        </Suspense>
      } />
      <Route path="/*" element={
        <Suspense fallback={<main><Preloader label="Loading storefront…" /></main>}>
          <Storefront />
        </Suspense>
      } />
    </Routes>
    </FeedbackProvider>
  </BrowserRouter>,
);
