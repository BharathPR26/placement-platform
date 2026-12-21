/**
 * RegisterPage — src/pages/RegisterPage.jsx
 *
 * Fields: USN, college email, phone, password, confirm password.
 * confirm_password is NEVER sent to the backend (backend rejects unknown fields).
 * On 201 success: show confirmation with full_name, department, and "check email" message.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import FormField from '../components/FormField/FormField.jsx';
import { validateRegistrationForm } from '../utils/validators.js';
import { formatError, mapFieldErrors } from '../utils/formatError.js';
import { ApiError } from '../services/apiClient.js';
import styles from './AuthPage.module.css';

const EMPTY = { usn: '', email: '', phone: '', password: '', confirmPassword: '' };
const EMPTY_ERRORS = { usn: null, email: null, phone: null, password: null, confirmPassword: null };

export default function RegisterPage() {
  useEffect(() => { document.title = 'Create account — Placement Predictor'; }, []);

  const { register } = useAuth();

  const [fields, setFields]       = useState(EMPTY);
  const [errors, setErrors]       = useState(EMPTY_ERRORS);
  const [submitting, setSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState(null);
  const [success, setSuccess]     = useState(null);  // { full_name, department }
  const [showPass, setShowPass]   = useState(false);
  const [showConf, setShowConf]   = useState(false);

  // Ref to the first field that has an error (for focus-management)
  const firstErrorRef = useRef(null);

  function set(field) {
    return (e) => {
      setFields((f) => ({ ...f, [field]: e.target.value }));
      // Clear the field error on change
      setErrors((err) => ({ ...err, [field]: null }));
      setGlobalError(null);
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGlobalError(null);

    // Client-side validation
    const clientErrors = validateRegistrationForm(fields);
    const hasClientError = Object.values(clientErrors).some(Boolean);
    if (hasClientError) {
      setErrors(clientErrors);
      // Move focus to the first invalid field
      requestAnimationFrame(() => {
        const el = document.querySelector('[aria-invalid="true"]');
        el?.focus();
      });
      return;
    }

    setSubmitting(true);
    try {
      // NEVER send confirmPassword — backend rejects unknown fields with 400.
      const data = await register({
        usn:      fields.usn.trim(),
        email:    fields.email.trim().toLowerCase(),
        phone:    fields.phone.trim(),
        password: fields.password,
      });
      setSuccess(data);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details) {
        // Map backend field errors to our error state
        const fieldMap = mapFieldErrors(err.details);
        setErrors((prev) => ({
          ...prev,
          usn:   fieldMap.usn   ?? prev.usn,
          email: fieldMap.email ?? prev.email,
          phone: fieldMap.phone ?? prev.phone,
          password: fieldMap.password ?? prev.password,
        }));
        requestAnimationFrame(() => {
          const el = document.querySelector('[aria-invalid="true"]');
          el?.focus();
        });
      } else {
        setGlobalError(formatError(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  /* ── Success screen ─────────────────────────────────────────────────── */
  if (success) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <div className={styles.successIcon} aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
          <h1 className={styles.successHeading}>
            Welcome, {success.full_name}!
          </h1>
          <p className={styles.successBody}>
            Your account has been created for <strong>{success.department}</strong>.
          </p>
          <p className={styles.successBody}>
            {success.email_confirmation_required === false ? 'You can log in now with your email and password.' : <>Check your email at <strong>{fields.email.trim()}</strong> and open
            the confirmation link. Then log in with that email and password.</>}
          </p>
          <Link to="/login" className={styles.btnPrimary} style={{ marginTop: 'var(--space-2)', textAlign: 'center' }}>
            Log in
          </Link>
        </div>
      </div>
    );
  }

  /* ── Form ───────────────────────────────────────────────────────────── */
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h1 className={styles.heading}>Create your account</h1>
          <p className={styles.sub}>
            Already have one?{' '}
            <Link to="/login" className={styles.link}>Log in</Link>
          </p>
        </div>



        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <FormField
            id="usn"
            label="USN"
            type="text"
            autoComplete="username"
            value={fields.usn}
            onChange={set('usn')}
            error={errors.usn}
            hint="Your college roll number, e.g. 1AB22CS001"
            inputProps={{ required: true, spellCheck: false }}
          />

          <FormField
            id="email"
            label="College email"
            type="email"
            autoComplete="email"
            value={fields.email}
            onChange={set('email')}
            error={errors.email}
            hint={fields.email.trim().toLowerCase().endsWith('@demo.college.edu')
              ? 'This is a sample address. Ask the college admin to open Administration → College records, find your USN and choose Set registration email. Once they save your own email there, enter it here.'
              : 'Your USN and email must already be on the college list. Ask your placement officer if your record is missing.'}
            inputProps={{ required: true, inputMode: 'email' }}
          />

          <FormField
            id="phone"
            label="Phone number"
            type="tel"
            autoComplete="tel"
            value={fields.phone}
            onChange={set('phone')}
            error={errors.phone}
            hint="10–15 digits. Spaces, dashes and a leading + are allowed."
            inputProps={{ required: true, inputMode: 'tel' }}
          />

          {/* Password with show/hide */}
          <div className={styles.passwordWrap}>
            <FormField
              id="password"
              label="Password"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              value={fields.password}
              onChange={set('password')}
              error={errors.password}
              hint="At least 8 characters"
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

          {/* Confirm password — browser only, never sent */}
          <div className={styles.passwordWrap}>
            <FormField
              id="confirmPassword"
              label="Confirm password"
              type={showConf ? 'text' : 'password'}
              autoComplete="new-password"
              value={fields.confirmPassword}
              onChange={set('confirmPassword')}
              error={errors.confirmPassword}
              inputProps={{ required: true }}
            />
            <button
              type="button"
              className={styles.showHide}
              onClick={() => setShowConf((v) => !v)}
              aria-label={showConf ? 'Hide confirm password' : 'Show confirm password'}
              aria-pressed={showConf}
            >
              {showConf ? 'Hide' : 'Show'}
            </button>
          </div>

        {globalError && (
          <div className={styles.globalError} role="alert" aria-live="assertive">
            {globalError}
          </div>
        )}
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
}
