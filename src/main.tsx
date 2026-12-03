import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import Storefront from './Storefront';
import Admin from './Admin';
import './styles.css';

const element = document.getElementById('root');
if (!element) throw new Error('Missing root element.');

createRoot(element).render(
  <BrowserRouter>
    <Routes>
      <Route path="/admin/*" element={<Admin />} />
      <Route path="/*" element={<Storefront />} />
    </Routes>
  </BrowserRouter>,
);
