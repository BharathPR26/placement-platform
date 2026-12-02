/**
 * App.jsx — routing shell (Sprint 2)
 *
 * Routes:
 *   /           → LandingPage        (public)
 *   /register   → RegisterPage       (guest only — redirect to /account if signed in)
 *   /login      → LoginPage          (guest only — redirect to /account if signed in)
 *   /account    → AccountPage        (protected — redirect to /login if not signed in)
 *   *           → NotFoundPage
 *
 * AuthProvider is in main.jsx (wraps everything including BrowserRouter).
 */
import { Routes, Route } from 'react-router-dom';
import AppLayout      from './layouts/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import GuestRoute     from './components/GuestRoute.jsx';
import LandingPage    from './pages/LandingPage.jsx';
import RegisterPage   from './pages/RegisterPage.jsx';
import LoginPage      from './pages/LoginPage.jsx';
import AccountPage    from './pages/AccountPage.jsx';
import NotFoundPage   from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public */}
        <Route index element={<LandingPage />} />

        {/* Guest-only: redirect signed-in users to /account */}
        <Route
          path="register"
          element={
            <GuestRoute>
              <RegisterPage />
            </GuestRoute>
          }
        />
        <Route
          path="login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />

        {/* Protected: redirect unauthenticated users to /login */}
        <Route
          path="account"
          element={
            <ProtectedRoute>
              <AccountPage />
            </ProtectedRoute>
          }
        />

        {/* Catch-all 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
