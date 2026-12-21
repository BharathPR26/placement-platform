/**
 * AccountPage — src/pages/AccountPage.jsx
 *
 * TEMPORARY — Sprint 2 placeholder for the protected account area.
 * Shows full_name, email, role (from GET /api/auth/me via useAuth),
 * and a Log out button.
 * Real dashboards arrive in later sprints.
 */
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import styles from './AccountPage.module.css';

const ROLE_LABELS = { student: 'Student', tpo: 'Placement Officer', admin: 'Administrator', department_admin: 'Department admin' };

export default function AccountPage() {
  useEffect(() => { document.title = 'My account — Placement Predictor'; }, []);

  const { user, logout } = useAuth();
  const navigate         = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  if (!user) return null;  // ProtectedRoute handles redirect; this is a safety net

  return (
    <section className={styles.section} aria-labelledby="account-heading">
      <div className={styles.card}>
        <div className={styles.top}>
          {/* Avatar initial */}
          <div className={styles.avatar} aria-hidden="true">
            {user.full_name?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div>
            <h1 id="account-heading" className={styles.name}>{user.full_name}</h1>
            <p className={styles.email}>{user.email}</p>
            <span className={`${styles.roleBadge} ${styles[`role_${user.role}`]}`}>
              {ROLE_LABELS[user.role] ?? user.role}
            </span>
          </div>
        </div>

        <hr className={styles.divider} />
        <nav className={styles.destinations} aria-label="My workspace">
          {user.role === 'department_admin' ? <Link to="/department">Department students</Link> : <><Link to={user.role === 'student' ? '/dashboard' : '/tpo'}>Open dashboard</Link>
          {user.role === 'student' && <Link to="/profile">Edit profile and certificates</Link>}
          <Link to="/companies">Browse companies</Link>
          {user.role === 'student' && <Link to="/history">Assessment history</Link>}
          {user.role === 'admin' && <Link to="/admin">Administration</Link>}</>}
        </nav>

        <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
          Log out
        </button>
      </div>
    </section>
  );
}
