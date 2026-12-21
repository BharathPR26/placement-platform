/**
 * Footer component — src/components/Footer/Footer.jsx (Sprint 2)
 */
import styles from './Footer.module.css';

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p className={styles.copy}>
          &copy; {YEAR} Placement Predictor &mdash; AI Campus Placement Intelligence Platform
        </p>
      </div>
    </footer>
  );
}
