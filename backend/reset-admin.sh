#!/usr/bin/env bash
# Run locally with Git Bash from a terminal on the backend machine.
set -euo pipefail
cd -- "$(dirname -- "$0")"
if [[ ! -t 0 ]]; then
  echo "Open Git Bash and run this command interactively." >&2
  exit 1
fi
IFS= read -rs -p "New college admin password (8 to 72 characters): " password
printf '\n'
IFS= read -rs -p "Type the new password again: " confirmation
printf '\n'
if [[ "$password" != "$confirmation" ]]; then
  echo "The passwords differ. Run the command again." >&2
  exit 1
fi
printf '%s' "$password" | node --input-type=module -e '
import { supabaseAdmin as db } from "./src/config/supabase.js";
import { registerBody } from "./src/validators/auth.validators.js";
async function reset() {
  let password = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) password += chunk;
  if (!registerBody.shape.password.safeParse(password).success)
    throw Error("Choose a password between 8 and 72 characters.");
  const {data: staff, error} = await db.from("tpo_users")
    .select("email,auth_user_id").eq("role","admin").single();
  if (error) throw Error("Could not identify exactly one college admin.");
  const account = await db.auth.admin.getUserById(staff.auth_user_id);
  const user = account.data?.user;
  if (account.error || user?.app_metadata?.role !== "admin" || user.email !== staff.email)
    throw Error("The staff record and admin login do not match.");
  const update = await db.auth.admin.updateUserById(user.id, {password});
  if (update.error) throw Error(update.error.message);
  console.log("Password updated. Log in as " + staff.email);
}
reset().catch(error => { console.error(error.message); process.exitCode = 1; });
'
