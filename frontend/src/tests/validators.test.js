/**
 * validators.test.js — src/tests/validators.test.js
 *
 * Tests for client-side registration validation helpers.
 */
import { describe, it, expect } from 'vitest';
import {
  validateUSN,
  validateEmail,
  validatePhone,
  validatePassword,
  validateConfirmPassword,
  validateRegistrationForm,
} from '../utils/validators.js';

describe('validateUSN', () => {
  it('accepts 5-char alphanumeric', () => { expect(validateUSN('AB123')).toBeNull(); });
  it('accepts 20-char alphanumeric', () => { expect(validateUSN('1AB22CS001XYZABC12345'.slice(0,20))).toBeNull(); });
  it('accepts mixed case', () => { expect(validateUSN('1AB22CS001')).toBeNull(); });
  it('rejects empty', () => { expect(validateUSN('')).toBeTruthy(); });
  it('rejects too short (4 chars)', () => { expect(validateUSN('AB12')).toBeTruthy(); });
  it('rejects too long (21 chars)', () => { expect(validateUSN('A'.repeat(21))).toBeTruthy(); });
  it('rejects spaces', () => { expect(validateUSN('AB 12')).toBeTruthy(); });
  it('rejects special chars', () => { expect(validateUSN('AB-12!')).toBeTruthy(); });
});

describe('validateEmail', () => {
  it('accepts standard email', () => { expect(validateEmail('student@college.edu')).toBeNull(); });
  it('rejects empty', () => { expect(validateEmail('')).toBeTruthy(); });
  it('rejects no @', () => { expect(validateEmail('notanemail')).toBeTruthy(); });
  it('rejects no domain', () => { expect(validateEmail('a@')).toBeTruthy(); });
  it('rejects spaces', () => { expect(validateEmail('a @b.com')).toBeTruthy(); });
});

describe('validatePhone', () => {
  it('accepts 10-digit number', () => { expect(validatePhone('9876543210')).toBeNull(); });
  it('accepts 15-digit number', () => { expect(validatePhone('987654321012345')).toBeNull(); });
  it('accepts leading +', () => { expect(validatePhone('+919876543210')).toBeNull(); });
  it('accepts spaces and dashes', () => { expect(validatePhone('+91 98765 43210')).toBeNull(); });
  it('accepts dashes', () => { expect(validatePhone('98765-43210')).toBeNull(); });
  it('rejects too short (9 digits)', () => { expect(validatePhone('987654321')).toBeTruthy(); });
  it('rejects too long (16 digits)', () => { expect(validatePhone('9876543210123456')).toBeTruthy(); });
  it('rejects empty', () => { expect(validatePhone('')).toBeTruthy(); });
  it('rejects letters', () => { expect(validatePhone('abcdefghij')).toBeTruthy(); });
});

describe('validatePassword', () => {
  it('accepts 8-char password', () => { expect(validatePassword('12345678')).toBeNull(); });
  it('accepts 72-char password', () => { expect(validatePassword('a'.repeat(72))).toBeNull(); });
  it('rejects empty', () => { expect(validatePassword('')).toBeTruthy(); });
  it('rejects 7-char password', () => { expect(validatePassword('1234567')).toBeTruthy(); });
  it('rejects 73-char password', () => { expect(validatePassword('a'.repeat(73))).toBeTruthy(); });
});

describe('validateConfirmPassword', () => {
  it('passes when values match', () => {
    expect(validateConfirmPassword('secret123', 'secret123')).toBeNull();
  });
  it('fails when values differ', () => {
    expect(validateConfirmPassword('wrong', 'secret123')).toBeTruthy();
  });
  it('fails when empty', () => {
    expect(validateConfirmPassword('', 'secret123')).toBeTruthy();
  });
});

describe('validateRegistrationForm', () => {
  const valid = {
    usn: '1AB22CS001', email: 'a@b.edu', phone: '9876543210',
    password: 'secret123', confirmPassword: 'secret123',
  };

  it('returns all nulls for a valid form', () => {
    const errs = validateRegistrationForm(valid);
    expect(Object.values(errs).every((v) => v === null)).toBe(true);
  });

  it('returns errors for each invalid field', () => {
    const errs = validateRegistrationForm({ usn: '', email: '', phone: '', password: '', confirmPassword: '' });
    expect(errs.usn).toBeTruthy();
    expect(errs.email).toBeTruthy();
    expect(errs.phone).toBeTruthy();
    expect(errs.password).toBeTruthy();
    expect(errs.confirmPassword).toBeTruthy();
  });
});
