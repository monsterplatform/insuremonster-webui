import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * /api/health is public and says only `{ status }` (minimum public exposure, owner 2026-12-13): no commit,
 * version, brand, service names, latencies or error text. The detail is served only to a caller that sends
 * the estate's internal token in `X-Internal-Health` (the deploy checkers, the commit-drift and rate-limit
 * alerts, the e2e pack). Unset, short or CHANGE_ME token = the detail is NEVER served (fail closed).
 * Compared as SHA-256 digests with timingSafeEqual, so neither content nor length leaks through timing.
 */
export const INTERNAL_HEALTH_HEADER = 'x-internal-health';

const MIN_TOKEN_LENGTH = 32;

function usableToken(value: string | undefined): string | null {
  const token = value?.trim();
  if (!token || token.length < MIN_TOKEN_LENGTH) return null;
  if (/^change_?me/i.test(token)) return null;
  return token;
}

export function internalHealthAllowed(req: Request): boolean {
  const want = usableToken(process.env.INTERNAL_HEALTH_TOKEN);
  if (!want) return false;
  const got = req.headers.get(INTERNAL_HEALTH_HEADER);
  if (!got) return false;
  const a = createHash('sha256').update(got).digest();
  const b = createHash('sha256').update(want).digest();
  return timingSafeEqual(a, b);
}

/** The whole body for an authorised caller; otherwise only its `status`. */
export function shapeHealth<T extends { status?: string }>(
  req: Request,
  detail: T
): T | { status: string | undefined } {
  return internalHealthAllowed(req) ? detail : { status: detail.status };
}
