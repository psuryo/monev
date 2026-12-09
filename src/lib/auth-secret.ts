/**
 * Returns the secret used to sign/encrypt Auth.js session tokens.
 *
 * There is deliberately NO hardcoded fallback: a known default secret would let
 * anyone forge session JWTs (including ADMIN roles). If the secret is missing
 * we throw so the server refuses to start / serve requests.
 *
 * `next build` is exempt (it may import this module while collecting page data
 * on machines without runtime secrets); the check still runs at `next start`.
 */
export function getAuthSecret(): string | undefined {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (secret) return secret;

  if (process.env.NEXT_PHASE === 'phase-production-build') return undefined;

  throw new Error(
    'AUTH_SECRET is not set. Refusing to start without a session signing secret. ' +
      'Generate one with `npx auth secret` or `openssl rand -base64 32` and set it in the environment.'
  );
}
