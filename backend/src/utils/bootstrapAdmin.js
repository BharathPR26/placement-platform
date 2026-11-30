/**
 * One-time script that creates the first admin account (SDD 6.6).
 *
 *   npm run bootstrap:admin -- --email you@example.com --name "Your Name"
 *
 * The password is asked for with hidden input. For automation you may pass
 * --password instead (it stays in your shell history, so avoid it on shared machines).
 */
import readline from 'node:readline';
import { z } from 'zod';
import { createFirstAdmin, BootstrapError } from '../services/bootstrap.service.js';

const inputSchema = z.object({
  email: z.string().trim().toLowerCase().email('--email must be a valid email address'),
  name: z.string().trim().min(2, '--name must be at least 2 characters').max(100),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be at most 72 characters'),
});

function readFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      flags[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return flags;
}

/** Prompts on stderr and hides what is typed. */
function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stderr, terminal: true });
    rl._writeToOutput = (text) => {
      // Show the question, but print nothing for the characters the user types.
      if (text.includes(question)) process.stderr.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stderr.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const flags = readFlags(process.argv.slice(2));

  if (!flags.email || !flags.name) {
    console.error('Usage: npm run bootstrap:admin -- --email you@example.com --name "Your Name"');
    process.exit(1);
  }

  let password = flags.password;
  if (!password) {
    if (!process.stdin.isTTY) {
      console.error('No terminal available for the password prompt. Pass --password instead.');
      process.exit(1);
    }
    password = await askHidden('Password for the new admin (8 to 72 characters): ');
  }

  const parsed = inputSchema.safeParse({ email: flags.email, name: flags.name, password });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) console.error(`- ${issue.message}`);
    process.exit(1);
  }

  const admin = await createFirstAdmin({
    email: parsed.data.email,
    full_name: parsed.data.name,
    password: parsed.data.password,
  });
  console.log(`Admin created: ${admin.full_name} <${admin.email}>`);
  console.log('You can now log in with POST /api/auth/login.');
}

main().catch((error) => {
  if (error instanceof BootstrapError) {
    console.error(error.message);
  } else {
    console.error('Bootstrap failed:', error?.message ?? error);
  }
  process.exit(1);
});
