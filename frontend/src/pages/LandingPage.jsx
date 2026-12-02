/**
 * LandingPage — src/pages/LandingPage.jsx
 *
 * Replaces the temporary health-check HomePage.
 * Shows: hero, "How it works" (SDD §1 four questions),
 *        "For students" and "For placement officers" sections.
 * No fake stats, no testimonials, no external images. Pure CSS / inline SVG.
 */
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import styles from './LandingPage.module.css';

/* ── Inline SVG icons ─────────────────────────────────────────────────── */
function IconTarget() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true"
         stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  );
}
function IconBarChart() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true"
         stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
    </svg>
  );
}
function IconSearch() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true"
         stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  );
}
function IconMap() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true"
         stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/>
      <line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>
    </svg>
  );
}

/* ── How it works cards ───────────────────────────────────────────────── */
const HOW_IT_WORKS = [
  {
    icon: <IconTarget />,
    q:    'Am I ready for this company?',
    desc: 'Get a company-specific readiness score powered by an ML model trained on placement patterns. Know exactly where you stand before you apply.',
  },
  {
    icon: <IconBarChart />,
    q:    'Why did I get this score?',
    desc: 'See the top factors — positive and negative — that drove your score. No black box: every prediction comes with a plain-English explanation.',
  },
  {
    icon: <IconSearch />,
    q:    'What am I missing?',
    desc: 'A skill-gap analysis compares your profile against the company\'s requirements and surfaces exactly what you still need — by skill, project count, CGPA and more.',
  },
  {
    icon: <IconMap />,
    q:    'What should I do next?',
    desc: 'Receive a 4-week personalised roadmap with weekly actions, practice tasks and milestones — ordered by the gaps that matter most for that company.',
  },
];

/* ── Feature lists ────────────────────────────────────────────────────── */
const STUDENT_FEATURES = [
  'Company-specific readiness score with an ML-based prediction',
  'Skill-gap breakdown: required vs preferred, technical vs soft',
  'AI-generated 4-week learning roadmap',
  'Auto-loaded academic data — no re-entering your marks',
  'Certificate upload and profile completion tracker',
  'Full prediction history saved for every company',
];

const TPO_FEATURES = [
  'Department-wise and company-wise readiness overview',
  'Filterable list of students below a readiness threshold',
  'Most common skill gaps across the cohort',
  'Compare readiness across companies at a glance',
  'Student lists by label: Ready, Near Ready, Needs Training',
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className={styles.page}>

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className={styles.hero} aria-labelledby="hero-heading">
        <div className={styles.heroBadge}>AI Campus Placement Intelligence</div>
        <h1 id="hero-heading" className={styles.heroHeading}>
          Know your placement readiness<br className={styles.heroBreak} />
          before the drive begins
        </h1>
        <p className={styles.heroSubtitle}>
          PlaceIQ gives every student a company-specific score, a plain-English
          explanation, a skill-gap analysis and a personalised roadmap — built on
          machine learning, not guesswork.
        </p>

        <div className={styles.heroCta}>
          {user ? (
            <Link to="/account" className={styles.btnPrimary}>
              Go to my account
            </Link>
          ) : (
            <>
              <Link to="/register" className={styles.btnPrimary}>
                Create account
              </Link>
              <Link to="/login" className={styles.btnSecondary}>
                Log in
              </Link>
            </>
          )}
        </div>
      </section>

      {/* ── How it works ──────────────────────────────────────────────── */}
      <section className={styles.section} aria-labelledby="how-heading">
        <div className={styles.sectionHeader}>
          <h2 id="how-heading" className={styles.sectionTitle}>How it works</h2>
          <p className={styles.sectionSubtitle}>
            Four questions drive every feature in the platform.
          </p>
        </div>

        <div className={styles.cardGrid}>
          {HOW_IT_WORKS.map(({ icon, q, desc }, i) => (
            <article key={i} className={styles.card}>
              <div className={styles.cardIcon}>{icon}</div>
              <h3 className={styles.cardQ}>{q}</h3>
              <p className={styles.cardDesc}>{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── For students + For TPO ─────────────────────────────────────── */}
      <section className={styles.forSection} aria-labelledby="for-heading">
        <h2 id="for-heading" className={styles.srOnly}>Who is it for?</h2>

        <div className={styles.forGrid}>
          {/* Students */}
          <div className={styles.forCard}>
            <div className={styles.forIcon} aria-hidden="true">
              {/* Graduate cap SVG */}
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                <path d="M6 12v5c3 3 9 3 12 0v-5"/>
              </svg>
            </div>
            <h3 className={styles.forTitle}>For students</h3>
            <ul className={styles.featureList}>
              {STUDENT_FEATURES.map((f, i) => (
                <li key={i} className={styles.featureItem}>
                  <span className={styles.featureDot} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            {!user && (
              <Link to="/register" className={styles.forCta}>
                Get started &rarr;
              </Link>
            )}
          </div>

          {/* TPO */}
          <div className={styles.forCard}>
            <div className={styles.forIcon} aria-hidden="true">
              {/* Briefcase SVG */}
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
              </svg>
            </div>
            <h3 className={styles.forTitle}>For placement officers</h3>
            <ul className={styles.featureList}>
              {TPO_FEATURES.map((f, i) => (
                <li key={i} className={styles.featureItem}>
                  <span className={styles.featureDot} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

    </div>
  );
}
