import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// The backend never keeps a Supabase session of its own.
const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

/**
 * Service-role client. Bypasses RLS, so ownership checks happen in our own code (ADG 8).
 * Server-side only. Use it for data access and Auth admin calls, never to sign users in.
 */
export const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, options);

/**
 * Anon client for sign-up, sign-in and token refresh. A Supabase client remembers the
 * session of the last sign-in, so a NEW client is created for every call. Sharing one
 * between requests would leak sessions across users.
 */
export function createAnonClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, options);
}
