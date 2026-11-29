/**
 * App.jsx — routing shell
 *
 * Routes (SDD §12 Sprint 1 unlock):
 *   /        → HomePage (temporary health-check page)
 *   *        → NotFoundPage
 *
 * All routes are wrapped in AppLayout (header + main + footer).
 */
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Layout shell wraps every page */}
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />

          {/* Catch-all 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
