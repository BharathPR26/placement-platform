import CalendarPage from './pages/CalendarPage.jsx';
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
import OverallPage from './pages/OverallPage.jsx';
import Assessments from './pages/Assessments.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import { DepartmentRecords } from './pages/AdminPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import {StudentDashboard,TpoDashboard} from './pages/Dashboards.jsx';
import Drives from './pages/Drives.jsx';
import PredictionPage from './pages/PredictionPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import CompaniesPage from './pages/CompaniesPage.jsx';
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
        <Route path="department/analytics" element={<ProtectedRoute roles={['department_admin']}><TpoDashboard departmentOnly /></ProtectedRoute>} />
        <Route path="department" element={<ProtectedRoute roles={['department_admin']}><DepartmentRecords /></ProtectedRoute>} />
        <Route path="admin" element={<ProtectedRoute roles={['admin']}><AdminPage /></ProtectedRoute>} />
        <Route path="roadmap" element={<ProtectedRoute roles={['student']}><OverallPage view="roadmap"/></ProtectedRoute>} />
        <Route path="progress" element={<ProtectedRoute roles={['student']}><OverallPage view="progress"/></ProtectedRoute>} />
        <Route path="overall-readiness" element={<ProtectedRoute roles={['student']}><OverallPage /></ProtectedRoute>} />
        <Route path="assessments" element={<ProtectedRoute roles={['student']}><Assessments /></ProtectedRoute>} />
        <Route path="dashboard" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
        <Route path="tpo" element={<ProtectedRoute roles={['admin','tpo']}><TpoDashboard /></ProtectedRoute>} />
        <Route path="schedules" element={<ProtectedRoute roles={['tpo']}><Drives staff /></ProtectedRoute>} />
        <Route path="companies/:companyId/readiness" element={<ProtectedRoute roles={['student']}><PredictionPage /></ProtectedRoute>} />
        <Route path="predictions/:id" element={<ProtectedRoute roles={['student']}><PredictionPage /></ProtectedRoute>} />
        <Route path="history" element={<ProtectedRoute roles={['student']}><HistoryPage /></ProtectedRoute>} />
        <Route path="calendar" element={<ProtectedRoute roles={['student']}><CalendarPage /></ProtectedRoute>} />
        <Route path="companies" element={<ProtectedRoute roles={['student','admin','tpo']}><CompaniesPage /></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute roles={['student']}><ProfilePage /></ProtectedRoute>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
