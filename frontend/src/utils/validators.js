/**
 * src/utils/validators.js
 *
 * Client-side validation helpers for auth forms.
 * Rules mirror the backend constraints; confirm_password is local-only.
 */

/** USN: 5–20 alphanumeric characters */
export function validateUSN(value) {
  if (!value || !value.trim()) return 'USN is required.';
  if (!/^[A-Za-z0-9]{5,20}$/.test(value.trim()))
    return 'USN must be 5–20 letters or digits, no spaces or symbols.';
  return null;
}

/** Email: basic RFC-ish format */
export function validateEmail(value) {
  if (!value || !value.trim()) return 'Email is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
    return 'Enter a valid email address.';
  return null;
}

/**
 * Phone: 10–15 digits, optional leading +, spaces and dashes allowed.
 * After stripping allowed characters we need 10–15 digits.
 */
export function validatePhone(value) {
  if (!value || !value.trim()) return 'Phone number is required.';
  const stripped = value.replace(/^[+]/, '').replace(/[\s-]/g, '');
  if (!/^\d{10,15}$/.test(stripped))
    return 'Enter a valid phone number (10–15 digits). Spaces, dashes and a leading + are allowed.';
  return null;
}

/** Password: 8–72 characters */
export function validatePassword(value) {
  if (!value) return 'Password is required.';
  if (value.length < 8)  return 'Password must be at least 8 characters.';
  if (value.length > 72) return 'Password must be at most 72 characters.';
  return null;
}

/** Confirm password: must match password */
export function validateConfirmPassword(value, password) {
  if (!value) return 'Please confirm your password.';
  if (value !== password) return 'Passwords do not match.';
  return null;
}

/**
 * Validate all registration fields in one pass.
 * Returns { usn, email, phone, password, confirmPassword } where
 * each key is null (valid) or an error string.
 */
export function validateRegistrationForm({ usn, email, phone, password, confirmPassword }) {
  return {
    usn:             validateUSN(usn),
    email:           validateEmail(email),
    phone:           validatePhone(phone),
    password:        validatePassword(password),
    confirmPassword: validateConfirmPassword(confirmPassword, password),
  };
}
