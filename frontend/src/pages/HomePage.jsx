/**
 * HomePage — src/pages/HomePage.jsx
 *
 * Temporary Sprint 1 home page.
 * Calls GET /api/health (SDD §12.2 — Public) and shows the API status.
 * This proves the frontend can reach the backend through the API client.
 *
 * NOT a real landing page — that is built in Sprint 2.
 */
import { useHealthCheck } from '../hooks/useHealthCheck.js';
import styles from './HomePage.module.css';

/** Badge variants map to the health status string from the backend. */
function StatusBadge({ status }) {
  const isOk = status === 'ok' || status === 'healthy';
  const cls = isOk ? styles.badgeOk : styles.badgeWarn;
  return (
    <span className={`${styles.badge} ${cls}`}>
      {isOk ? '● Online' : `● ${status ?? 'Unknown'}`}
    </span>
  );
}

export default function HomePage() {
  const { loading, data, error, refetch } = useHealthCheck();

  return (
    <section className={styles.section}>
      {/* Hero */}
      <div className={styles.hero}>
        <span className={styles.eyebrow}>Sprint 1 — App Shell</span>
        <h1 className={styles.heading}>
          AI Placement Intelligence Platform
        </h1>
        <p className={styles.subtitle}>
          Building the foundation. The backend connection check below confirms
          the frontend API client is wired up correctly.
        </p>
      </div>

      {/* Health card */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle}>API Health Check</h2>
          <code className={styles.endpoint}>GET /api/health</code>
        </div>

        <div className={styles.cardBody}>
          {loading && (
            <div className={styles.state}>
              <span className={styles.spinner} aria-hidden="true" />
              <span className={styles.stateText}>Contacting backend…</span>
            </div>
          )}

          {!loading && error && (
            <div className={styles.state}>
              <span className={`${styles.badge} ${styles.badgeError}`}>
                ● Error
              </span>
              <p className={styles.errorMsg}>
                <strong>{error.code}</strong>: {error.message}
              </p>
              {error.status > 0 && (
                <p className={styles.errorDetail}>HTTP {error.status}</p>
              )}
            </div>
          )}

          {!loading && data && (
            <dl className={styles.details}>
              <div className={styles.row}>
                <dt>Status</dt>
                <dd><StatusBadge status={data.status} /></dd>
              </div>

              {data.ml_reachable !== undefined && (
                <div className={styles.row}>
                  <dt>ML Service</dt>
                  <dd>
                    <span
                      className={`${styles.badge} ${
                        data.ml_reachable ? styles.badgeOk : styles.badgeWarn
                      }`}
                    >
                      {data.ml_reachable ? '● Reachable' : '● Unreachable'}
                    </span>
                  </dd>
                </div>
              )}

              {data.version && (
                <div className={styles.row}>
                  <dt>API Version</dt>
                  <dd>{data.version}</dd>
                </div>
              )}

              {data.environment && (
                <div className={styles.row}>
                  <dt>Environment</dt>
                  <dd>{data.environment}</dd>
                </div>
              )}

              {data.timestamp && (
                <div className={styles.row}>
                  <dt>Server Time</dt>
                  <dd>{new Date(data.timestamp).toLocaleString()}</dd>
                </div>
              )}
            </dl>
          )}
        </div>

        <div className={styles.cardFooter}>
          <button
            type="button"
            className={styles.refetchBtn}
            onClick={refetch}
            disabled={loading}
          >
            {loading ? 'Checking…' : 'Re-check'}
          </button>
          <span className={styles.note}>
            Base URL: <code>{import.meta.env.VITE_API_BASE_URL}</code>
          </span>
        </div>
      </div>

      {/* Sprint note */}
      <p className={styles.disclaimer}>
        This page is a temporary Sprint 1 scaffold. The real landing page,
        login and registration will be built in Sprint 2.
      </p>
    </section>
  );
}
