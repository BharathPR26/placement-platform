/**
 * GuestRoute — src/components/GuestRoute.jsx
 *
 * Renders children only when NO user is signed in.
 * Signed-in users are redirected to /account (or the `next` param).
 * During session restore (loading === true), shows a spinner.
 */
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import styles from './RouteGuard.module.css';

export default function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className={styles.center}>
        <span className={styles.spinner} aria-label="Loading…" role="status" />
      </div>
    );
  }

  if (user) {
    // If the URL has a ?next= param, honour it; otherwise go to /account.
    const params = new URLSearchParams(location.search);
    const next   = params.get('next') || '/account';
    return <Navigate to={next} replace />;
  }

  return children;
}
