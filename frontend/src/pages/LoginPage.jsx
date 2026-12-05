/**
 * LoginPage â€” src/pages/LoginPage.jsx
 *
 * Fields: email, password (with show/hide toggle).
 * On success: stores tokens, redirects to ?next= or /account.
 * No "Forgot password" link â€” that endpoint does not exist (ADG 13).
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { BrandMark, homeFor } from '../components/WorkspaceShell.jsx';
import FormField from '../components/FormField/FormField.jsx';
import { formatError } from '../utils/formatError.js';
import { ApiError } from '../services/apiClient.js';
import { resendConfirmation } from '../services/authService.js';
import styles from './AuthPage.module.css';

export default function LoginPage() {
  useEffect(() => { document.title = 'Log in â€” PlaceIQ'; }, []);

  const { login } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [showPass, setShowPass]   = useState(false);
  const [emailErr, setEmailErr]   = useState(null);
  const [passErr, setPassErr]     = useState(null);
  const [globalError, setGlobalError] = useState(null);
  const [submitting, setSubmitting]   = useState(false);

  const [pendingEmail, setPendingEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState('');

  async function handleResend() {
    setResending(true);
    setResendStatus('');
    try {
      await resendConfirmation(pendingEmail);
      setResendStatus('Check your inbox and spam folder. Open the latest confirmation link, then log in.');
    } catch (err) {
      setResendStatus(formatError(err));
    } finally {
      setResending(false);
    }
  }

  // Where to go after a successful login
  const params  = new URLSearchParams(location.search);
  const nextUrl = params.get('next');

  function clearErrors() {
    setEmailErr(null);
    setPassErr(null);
    setGlobalError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    clearErrors();
    setPendingEmail('');
    setResendStatus('');

    // Minimal client-side presence checks
    let hasError = false;
    if (!email.trim()) { setEmailErr('Email is required.'); hasError = true; }
    if (!password)     { setPassErr('Password is required.');  hasError = true; }
    if (hasError) {
      requestAnimationFrame(() => { document.querySelector('[aria-invalid="true"]')?.focus(); });
      return;
    }

    setSubmitting(true);
    try {
      const identity = await login(email.trim().toLowerCase(), password);
      navigate(nextUrl?.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : homeFor(identity.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details) {
        err.details.forEach((d) => {
          if (d.field === 'email')    setEmailErr(d.message);
          if (d.field === 'password') setPassErr(d.message);
        });
        requestAnimationFrame(() => { document.querySelector('[aria-invalid="true"]')?.focus(); });
      } else {
        if (err.code === 'EMAIL_NOT_CONFIRMED') setPendingEmail(email.trim().toLowerCase());
        setGlobalError(formatError(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.loginFrame}>
      <aside className={styles.loginIntro}>
        <span className={styles.introBrand}><BrandMark/>PlaceIQ</span>
        <h2>Your placement <br/>workspace.</h2>
        <p>Explore company requirements, understand your readiness score and plan what to practise next.</p>
        <div className={styles.campus} aria-hidden="true"><i/><i/><i/><i/><i/></div>
      </aside>
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h1 className={styles.heading}>Log in to PlaceIQ</h1>
          <p className={styles.sub}>
            Students and staff use their college account. New student?{' '}
            <Link to="/register" className={styles.link}>Create an account</Link>
          </p>
        </div>

        {globalError && (
          <div className={styles.globalError} role="alert" aria-live="assertive">
            {globalError}
          </div>
        )}

        {pendingEmail && (
          <div>
            <button type="button" disabled={resending} onClick={handleResend}>
              {resending ? 'Sending…' : 'Resend confirmation email'}
            </button>
            <p role="status">{resendStatus}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <FormField
            id="login-email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => { setPendingEmail(''); setEmail(e.target.value); setEmailErr(null); setGlobalError(null); }}
            error={emailErr}
            inputProps={{ required: true, inputMode: 'email' }}
          />

          <div className={styles.passwordWrap}>
            <FormField
              id="login-password"
              label="Password"
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setPassErr(null); setGlobalError(null); }}
              error={passErr}
              inputProps={{ required: true }}
            />
            <button
              type="button"
              className={styles.showHide}
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              aria-pressed={showPass}
            >
              {showPass ? 'Hide' : 'Show'}
            </button>
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? 'Logging inâ€¦' : 'Log in'}
          </button>
        </form>
      </div>
    </div>
  );
}
