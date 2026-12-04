/**
 * AppLayout — src/layouts/AppLayout.jsx
 *
 * Layout shell: sticky header, flex-growing main content area, footer.
 * Responsive for desktop, tablet and mobile (ADG 12).
 *
 * Usage:
 *   <AppLayout>
 *     <Outlet />   ← react-router nested routes render here
 *   </AppLayout>
 */
import { useAuth } from '../hooks/useAuth.jsx';
import WorkspaceShell from '../components/WorkspaceShell.jsx';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../components/Header/Header.jsx';
import Footer from '../components/Footer/Footer.jsx';
import styles from './AppLayout.module.css';

export default function AppLayout() {
  const {user}=useAuth();
  const {pathname}=useLocation();
  if (user && pathname !== '/') return <WorkspaceShell/>;
  return (
    <div className={styles.root}>
      <Header />
      <main className={styles.main} id="main-content">
        <div className={`container ${styles.contentWrapper}`}>
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
