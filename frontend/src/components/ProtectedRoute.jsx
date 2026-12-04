/**
 * ProtectedRoute — src/components/ProtectedRoute.jsx
 *
 * Renders children when the user is signed in.
 * While the session is restoring (loading === true), shows a spinner.
 * When no session, redirects to /login and remembers the intended path
 * in the `next` query param so the login page can redirect back.
 */
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import styles from './RouteGuard.module.css';
import '../styles/workspace.css';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className={styles.center}>
        <span className={styles.spinner} aria-label="Loading…" role="status" />
      </div>
    );
  }

  if (!user) {
    const next = location.pathname + location.search;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }

  if (roles && !roles.includes(user.role)) return <Navigate to="/account" replace />;
  return roles ? <div className="placement-workspace">{children}</div> : children;
}
