/**
 * Header component — src/components/Header/Header.jsx
 *
 * Responsive app header: logo on the left, placeholder nav on the right.
 * Nav links are stubs — auth-aware navigation is built in Sprint 2.
 */
import styles from './Header.module.css';

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        {/* Logo / wordmark */}
        <a href="/" className={styles.logo} aria-label="PlaceIQ home">
          <span className={styles.logoMark} aria-hidden="true">IQ</span>
          <span className={styles.logoText}>PlaceIQ</span>
        </a>

        {/* Primary navigation — stubs until Sprint 2 */}
        <nav className={styles.nav} aria-label="Primary navigation">
          <ul className={styles.navList}>
            <li>
              <a href="/" className={styles.navLink}>Home</a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
