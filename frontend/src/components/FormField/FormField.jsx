/**
 * FormField — src/components/FormField/FormField.jsx
 *
 * Reusable labelled input with error display.
 * Errors are announced with aria-live="polite".
 */
import styles from './FormField.module.css';

/**
 * @param {object} props
 * @param {string}  props.id
 * @param {string}  props.label
 * @param {string}  props.type
 * @param {string}  [props.autoComplete]
 * @param {string}  [props.value]
 * @param {function} props.onChange
 * @param {string}  [props.error]
 * @param {string}  [props.hint]
 * @param {object}  [props.inputProps]  — spread onto the <input>
 */
export default function FormField({
  id,
  label,
  type = 'text',
  autoComplete,
  value,
  onChange,
  error,
  hint,
  inputProps = {},
}) {
  const errorId = `${id}-error`;
  const hintId  = `${id}-hint`;
  const ariaDesc = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>

      {hint && (
        <p id={hintId} className={styles.hint}>{hint}</p>
      )}

      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        aria-describedby={ariaDesc}
        aria-invalid={!!error}
        className={`${styles.input} ${error ? styles.inputError : ''}`}
        {...inputProps}
      />

      <div aria-live="polite" aria-atomic="true" className={styles.errorWrap}>
        {error && (
          <p id={errorId} className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
