/**
 * Header component — src/components/Header/Header.jsx
 *
 * Sprint 2: auth-aware nav + responsive mobile menu.
 * Guests: Home | Log in | Register (button)
 * Signed in: user name + role badge | Log out
 */
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import {BrandMark} from '../WorkspaceShell.jsx';
import styles from './Header.module.css';

/** Role → readable label */
const ROLE_LABELS = { student: 'Student', tpo: 'TPO', admin: 'Admin', department_admin: 'Department admin' };

const destinations = {
  department_admin: [['/department','Department students']],
  student: [['/dashboard', 'Dashboard'], ['/profile', 'Profile'], ['/companies', 'Companies'], ['/history', 'History']],
  tpo: [['/tpo', 'Dashboard'], ['/companies', 'Companies']],
  admin: [['/admin', 'Administration'], ['/tpo', 'Dashboard'], ['/companies', 'Companies']],
};

export default function Header() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  function toggleMenu() { setMenuOpen((v) => !v); }
  function closeMenu()  { setMenuOpen(false); }

  const workspaceLinks = (user && destinations[user.role] || []).map(([path, label]) => (
    <NavLink key={path} to={path} onClick={closeMenu}
      className={({ isActive }) => isActive ? styles.navLink + ' ' + styles.navLinkActive : styles.navLink}>
      {label}
    </NavLink>
  ));

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        {/* Logo */}
        <Link to="/" className={styles.logo} aria-label="Placement Predictor home" onClick={closeMenu}>
          <span className={styles.logoMark} aria-hidden="true"><BrandMark/></span>
          <span className={styles.logoText}>Placement Predictor</span>
        </Link>

        {/* Desktop nav */}
        <nav className={styles.nav} aria-label="Primary navigation">
          {user ? (
            <div className={styles.authRow}>
              {workspaceLinks}
              <span className={styles.userName}>{user.full_name}</span>
              <span className={`${styles.roleBadge} ${styles[`role_${user.role}`]}`}>
                {ROLE_LABELS[user.role] ?? user.role}
              </span>
              <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
                Log out
              </button>
            </div>
          ) : (
            <ul className={styles.navList}>
              <li>
                <NavLink to="/" end className={({ isActive }) => `${styles.navLink}${isActive ? ` ${styles.navLinkActive}` : ''}`}>
                  Home
                </NavLink>
              </li>
              <li>
                <NavLink to="/login" className={({ isActive }) => `${styles.navLink}${isActive ? ` ${styles.navLinkActive}` : ''}`}>
                  Log in
                </NavLink>
              </li>
              <li>
                <Link to="/register" className={styles.registerBtn}>
                  Register
                </Link>
              </li>
            </ul>
          )}
        </nav>

        {/* Hamburger (mobile only) */}
        <button
          type="button"
          className={styles.hamburger}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={toggleMenu}
        >
          <span className={`${styles.bar} ${menuOpen ? styles.barOpen1 : ''}`} />
          <span className={`${styles.bar} ${menuOpen ? styles.barOpen2 : ''}`} />
          <span className={`${styles.bar} ${menuOpen ? styles.barOpen3 : ''}`} />
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div id="mobile-menu" className={styles.mobileMenu} role="dialog" aria-label="Navigation menu">
          {user ? (
            <div className={styles.mobileAuthSection}>
              <nav aria-label="Workspace">{workspaceLinks}</nav>
              <p className={styles.mobileUserName}>{user.full_name}</p>
              <span className={`${styles.roleBadge} ${styles[`role_${user.role}`]}`}>
                {ROLE_LABELS[user.role] ?? user.role}
              </span>
              <button type="button" className={styles.mobileLogoutBtn} onClick={handleLogout}>
                Log out
              </button>
            </div>
          ) : (
            <ul className={styles.mobileNavList}>
              <li>
                <Link to="/" className={styles.mobileNavLink} onClick={closeMenu}>Home</Link>
              </li>
              <li>
                <Link to="/login" className={styles.mobileNavLink} onClick={closeMenu}>Log in</Link>
              </li>
              <li>
                <Link to="/register" className={`${styles.mobileNavLink} ${styles.mobileRegisterLink}`} onClick={closeMenu}>
                  Register
                </Link>
              </li>
            </ul>
          )}
        </div>
      )}
    </header>
  );
}
