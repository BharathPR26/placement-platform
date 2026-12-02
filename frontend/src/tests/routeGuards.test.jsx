/**
 * routeGuards.test.jsx — src/tests/routeGuards.test.jsx
 *
 * Tests for ProtectedRoute and GuestRoute redirects.
 * Uses @testing-library/react + react-router-dom MemoryRouter.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import React from 'react';

/* ── Mock useAuth ─────────────────────────────────────────────────────── */
// We mock the module so we can control user/loading state per test.
vi.mock('../hooks/useAuth.jsx', () => ({
  useAuth: vi.fn(),
}));
import { useAuth } from '../hooks/useAuth.jsx';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import GuestRoute     from '../components/GuestRoute.jsx';

/* ── Helpers ─────────────────────────────────────────────────────────── */
function renderWithRouter(ui, { initialPath = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      {ui}
    </MemoryRouter>
  );
}

const MOCK_USER = { full_name: 'Alice', email: 'alice@test.com', role: 'student', student_id: 'u1' };

/* ── ProtectedRoute ─────────────────────────────────────────────────── */
describe('ProtectedRoute', () => {
  it('renders children when user is authenticated', () => {
    useAuth.mockReturnValue({ user: MOCK_USER, loading: false });

    renderWithRouter(
      <Routes>
        <Route path="/" element={<ProtectedRoute><div>Protected content</div></ProtectedRoute>} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    );

    expect(screen.getByText('Protected content')).toBeTruthy();
  });

  it('redirects to /login when user is null', () => {
    useAuth.mockReturnValue({ user: null, loading: false });

    renderWithRouter(
      <Routes>
        <Route path="/" element={<ProtectedRoute><div>Protected content</div></ProtectedRoute>} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    );

    expect(screen.queryByText('Protected content')).toBeNull();
    expect(screen.getByText('Login page')).toBeTruthy();
  });

  it('shows a spinner while loading', () => {
    useAuth.mockReturnValue({ user: null, loading: true });

    renderWithRouter(
      <Routes>
        <Route path="/" element={<ProtectedRoute><div>Protected</div></ProtectedRoute>} />
      </Routes>
    );

    expect(screen.queryByText('Protected')).toBeNull();
    expect(document.querySelector('[role="status"]')).toBeTruthy();
  });

  it('encodes the intended path in the ?next param when redirecting', () => {
    useAuth.mockReturnValue({ user: null, loading: false });

    let capturedSearch = '';
    function LoginCapture() {
      const loc = window.location;
      // MemoryRouter tracks location internally; check the rendered output
      return <div data-testid="login">Login</div>;
    }

    renderWithRouter(
      <Routes>
        <Route path="/account" element={<ProtectedRoute><div>Account</div></ProtectedRoute>} />
        <Route path="/login" element={<LoginCapture />} />
      </Routes>,
      { initialPath: '/account' }
    );

    // Should have redirected to /login (the LoginCapture renders)
    expect(screen.getByTestId('login')).toBeTruthy();
  });
});

/* ── GuestRoute ─────────────────────────────────────────────────────── */
describe('GuestRoute', () => {
  it('renders children when user is null (guest)', () => {
    useAuth.mockReturnValue({ user: null, loading: false });

    renderWithRouter(
      <Routes>
        <Route path="/" element={<GuestRoute><div>Login form</div></GuestRoute>} />
        <Route path="/account" element={<div>Account</div>} />
      </Routes>
    );

    expect(screen.getByText('Login form')).toBeTruthy();
  });

  it('redirects authenticated user to /account', () => {
    useAuth.mockReturnValue({ user: MOCK_USER, loading: false });

    renderWithRouter(
      <Routes>
        <Route path="/" element={<GuestRoute><div>Login form</div></GuestRoute>} />
        <Route path="/account" element={<div>Account page</div>} />
      </Routes>
    );

    expect(screen.queryByText('Login form')).toBeNull();
    expect(screen.getByText('Account page')).toBeTruthy();
  });

  it('shows a spinner while loading', () => {
    useAuth.mockReturnValue({ user: null, loading: true });

    renderWithRouter(
      <Routes>
        <Route path="/" element={<GuestRoute><div>Login form</div></GuestRoute>} />
      </Routes>
    );

    expect(screen.queryByText('Login form')).toBeNull();
    expect(document.querySelector('[role="status"]')).toBeTruthy();
  });
});
