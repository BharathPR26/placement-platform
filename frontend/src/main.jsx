/**
 * main.jsx — application entry point (Sprint 2)
 *
 * Order matters:
 *  1. Global CSS (tokens + reset)
 *  2. BrowserRouter — must wrap AuthProvider so hooks can use useNavigate
 *  3. AuthProvider — owns the single auth state for the whole tree
 *  4. App — the routing shell
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth.jsx';
import './styles/global.css';
import App from './App.jsx';

const rootEl = document.getElementById('root');

createRoot(rootEl).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
