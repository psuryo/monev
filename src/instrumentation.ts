import { getAuthSecret } from '@/lib/auth-secret';
import { requireDb } from '@/lib/db';

// Runs once when the server starts, before it handles any request.
// Fail fast if required configuration is missing. Throwing alone is not enough:
// Next.js logs "Failed to prepare server" but keeps the process alive, so we
// exit explicitly on the Node.js runtime.
export function register() {
  try {
    getAuthSecret();
    requireDb();
  } catch (err) {
    console.error(`[startup] ${err instanceof Error ? err.message : String(err)}`);
    if (process.env.NEXT_RUNTIME === 'nodejs') process.exit(1);
    throw err;
  }
}
