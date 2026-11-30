import * as authUsers from '../models/authUsers.model.js';
import * as tpoUsers from '../models/tpoUsers.model.js';

/** Raised for problems the person running the bootstrap script can fix. */
export class BootstrapError extends Error {
  constructor(message) {
    super(message);
    this.name = 'BootstrapError';
  }
}

/**
 * Creates the FIRST admin account (SDD 6.6). Allowed once: it refuses to run if any
 * admin already exists. Later staff accounts are created through the admin API.
 * The account is pre-confirmed because the person running this script owns the system.
 */
export async function createFirstAdmin({ email, full_name: fullName, password }) {
  if (await tpoUsers.adminExists()) {
    throw new BootstrapError('An admin account already exists. Bootstrap can only be run once.');
  }

  let authUser;
  try {
    authUser = await authUsers.createConfirmedUser({ email, password, role: 'admin' });
  } catch (error) {
    if (error?.code === 'email_exists' || error?.code === 'user_already_exists') {
      throw new BootstrapError(`An account with ${email} already exists in Supabase Auth.`);
    }
    throw error;
  }

  try {
    await tpoUsers.insert({ auth_user_id: authUser.id, full_name: fullName, email, role: 'admin' });
  } catch (error) {
    await authUsers.deleteUser(authUser.id); // leave nothing half-created
    throw error;
  }

  return { auth_user_id: authUser.id, email, full_name: fullName, role: 'admin' };
}
