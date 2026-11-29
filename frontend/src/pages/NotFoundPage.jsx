/**
 * NotFoundPage — src/pages/NotFoundPage.jsx
 *
 * Rendered by the catch-all route (*) in the router.
 */
import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.css';

export default function NotFoundPage() {
  return (
    <section className={styles.section}>
      <div className={styles.code} aria-hidden="true">404</div>
      <h1 className={styles.heading}>Page not found</h1>
      <p className={styles.message}>
        The page you&rsquo;re looking for doesn&rsquo;t exist or has been moved.
      </p>
      <Link to="/" className={styles.homeLink}>
        &larr; Back to home
      </Link>
    </section>
  );
}
