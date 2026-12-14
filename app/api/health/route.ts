import { NextResponse } from 'next/server';
import { shapeHealth } from '../../../lib/health/internalHealth';

/**
 * Liveness, plus the commit this image was built from (Dockerfile BUILD_COMMIT) so a deploy is
 * proven over HTTPS rather than by root on the box. `unknown` means not proven, never "latest".
 * Deliberately unauthenticated and free of config: health checkers send no credentials.
 */
// PUBLIC answer = `status` only; commit/services need the X-Internal-Health token (lib/health/internalHealth.ts).
export const dynamic = 'force-dynamic';

export function GET(req: Request) {
  return NextResponse.json(
    shapeHealth(req, {
      status: 'ok',
      timestamp: new Date().toISOString(),
      commit: process.env.BUILD_COMMIT || 'unknown',
    }),
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
