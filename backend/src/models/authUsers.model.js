import { supabaseAdmin, createAnonClient } from '../config/supabase.js';

/**
 * Data access for Supabase Auth (accounts, sessions, tokens). No business rules here.
 * Every function returns data or throws the original Supabase error; the service layer
 * decides what that error means for the client.
 */

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

/** Public sign-up. Supabase sends the confirmation email when "Confirm email" is on. */
export async function signUp({ email, password }) {
  return unwrap(await createAnonClient().auth.signUp({ email, password }));
}

export async function resendConfirmation(email) {
  return unwrap(await createAnonClient().auth.resend({ type: 'signup', email }));
}

/** Writes app_metadata.role. Only the backend can do this (ADG 8). */
export async function setUserRole(userId, role) {
  return unwrap(await supabaseAdmin.auth.admin.updateUserById(userId, { app_metadata: { role } }));
}

/**
 * Creates an already-confirmed account (used by the first-admin bootstrap and
 * local development student registration when Supabase public signUp cannot send
 * confirmation emails to demo domains).
 */
export async function createConfirmedUser({ email, password, role }) {
  const data = await unwrap(
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role },
    }),
  );
  return data.user;
}

export async function confirmDemoStudent(userId, email) {
  const admin = supabaseAdmin.auth.admin;
  const { user } = unwrap(await admin.getUserById(userId));
  if (user.email !== email || user.app_metadata?.role !== 'student') return false;
  unwrap(await admin.updateUserById(userId, { email_confirm: true }));
  return true;
}

export async function deleteUser(userId) {
  return unwrap(await supabaseAdmin.auth.admin.deleteUser(userId));
}

export async function signInWithPassword({ email, password }) {
  return unwrap(await createAnonClient().auth.signInWithPassword({ email, password }));
}

export async function refreshSession(refreshToken) {
  return unwrap(await createAnonClient().auth.refreshSession({ refresh_token: refreshToken }));
}

/** Asks Supabase to validate the access token (signature, expiry and live session). */
export async function getUserByToken(accessToken) {
  const data = await unwrap(await supabaseAdmin.auth.getUser(accessToken));
  if (!data?.user) {
    throw new Error('Supabase returned no user for a valid token');
  }
  return data.user;
}

/** Revokes every session of the token's owner (SDD 6.3). */
export async function signOutAllSessions(accessToken) {
  return unwrap(await supabaseAdmin.auth.admin.signOut(accessToken, 'global'));
}
