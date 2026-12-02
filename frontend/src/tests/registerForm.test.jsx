/**
 * registerForm.test.jsx — src/tests/registerForm.test.jsx
 *
 * Proves that the registration form NEVER includes confirm_password
 * in the data passed to the register() function.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

vi.mock('../hooks/useAuth.jsx', () => ({
  useAuth: vi.fn(),
}));
import { useAuth } from '../hooks/useAuth.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';

function renderRegisterPage() {
  return render(
    <MemoryRouter>
      <RegisterPage />
    </MemoryRouter>
  );
}

/** Fill all fields by their input id — avoids label-text ambiguity with aria-labels */
function fillForm({ usn = '1AB22CS001', email = 'alice@college.edu', phone = '9876543210',
                    password = 'secure123', confirmPassword = 'secure123' } = {}) {
  fireEvent.change(document.getElementById('usn'),             { target: { value: usn } });
  fireEvent.change(document.getElementById('email'),           { target: { value: email } });
  fireEvent.change(document.getElementById('phone'),           { target: { value: phone } });
  fireEvent.change(document.getElementById('password'),        { target: { value: password } });
  fireEvent.change(document.getElementById('confirmPassword'), { target: { value: confirmPassword } });
}

describe('RegisterPage — confirm_password never sent', () => {
  let mockRegister;

  beforeEach(() => {
    mockRegister = vi.fn().mockResolvedValue({
      student_id:  'u1',
      full_name:   'Alice Smith',
      department:  'Computer Science',
      usn:         '1AB22CS001',
      email:       'alice@college.edu',
      batch_year:   2022,
    });
    useAuth.mockReturnValue({ user: null, loading: false, register: mockRegister });
  });

  it('calls register with exactly { usn, email, phone, password } — never confirm_password', async () => {
    renderRegisterPage();
    fillForm();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(mockRegister).toHaveBeenCalledOnce());

    const arg = mockRegister.mock.calls[0][0];
    expect(arg).toHaveProperty('usn');
    expect(arg).toHaveProperty('email');
    expect(arg).toHaveProperty('phone');
    expect(arg).toHaveProperty('password');
    expect(arg).not.toHaveProperty('confirmPassword');
    expect(arg).not.toHaveProperty('confirm_password');
  });

  it('shows the success screen on 201 with full_name and department', async () => {
    renderRegisterPage();
    fillForm();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => screen.getByText(/Welcome, Alice Smith/i));
    expect(screen.getByText(/Computer Science/i)).toBeTruthy();
    expect(screen.getByText(/Check your email/i)).toBeTruthy();
  });

  it('shows a client-side error when passwords do not match — no network call made', async () => {
    renderRegisterPage();
    fillForm({ confirmPassword: 'different999' });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => screen.getByText(/Passwords do not match/i));
    expect(mockRegister).not.toHaveBeenCalled();
  });
});
