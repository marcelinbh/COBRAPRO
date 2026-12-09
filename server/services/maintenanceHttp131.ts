import type { RequestHandler, Response } from 'express';
import { createHash } from 'node:crypto';
import { hostname } from 'node:os';
import { readDataGeneration131 } from './dataGeneration131';

export const MAINTENANCE_HTTP_ERROR131 = 'Serviço temporariamente indisponível para manutenção. Tente novamente em instantes.';

const RUNTIME_PIN131 = 'APP131-RETIREMENT-DRAIN-02' as const;
const NODE131 = createHash('sha256').update(hostname(), 'utf8').digest('hex');
let inFlight131 = 0;
let abortedBeforeFinish131 = 0;

/** Read-only memory snapshot, no DB/env/request data or claimed Git revision. */
export function getDrainMetrics131(): Readonly<{
  protocol: '131'; inFlight: number; abortedBeforeFinish: number; drainable: boolean;
  scope: 'http-responses'; runtimePin: typeof RUNTIME_PIN131; node: string;
}> {
  return Object.freeze({ protocol: '131', inFlight: inFlight131,
    abortedBeforeFinish: abortedBeforeFinish131,
    drainable: inFlight131 === 0 && abortedBeforeFinish131 === 0,
    scope: 'http-responses', runtimePin: RUNTIME_PIN131, node: NODE131 });
}

function unavailable131(res: Response): void {
  res.set({ 'Retry-After': '30', 'Cache-Control': 'no-store' });
  res.status(503).json({ error: MAINTENANCE_HTTP_ERROR131 });
}

/**
 * Register before every API ingress, including autocadastro and body parsers.
 * req.path is Express's raw pathname, not forwarded headers or a normalized URL.
 * Match the API segment case-insensitively, as Express's default routes do.
 * Only exact GET/HEAD health bypasses the read; UI/static paths remain untouched.
 *
 * One fresh reserved-state read per API request; no cache or generation fallback.
 * Protected tRPC may read again at its existing boundary: intentionally unchanged.
 * inFlight includes the state await and accepted HTTP response lifetime, not SQL,
 * workers or providers after response close. It observes; it does not cancel or
 * automatically drain. Premature close permanently taints this process's HTTP
 * drainability: zero responses cannot prove an abandoned handler/I/O finished.
 * No reset API; replace through normal publication, and drain other writers separately.
 */
export const maintenanceHttp131: RequestHandler = async (req, res, next) => {
  const path = req.path;
  if (!/^\/api(?:\/|$)/i.test(path) ||
      (path === '/api/health' && (req.method === 'GET' || req.method === 'HEAD'))) {
    next();
    return;
  }

  // Count before the first await, and release exactly once even if both fire.
  inFlight131++;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    inFlight131--;
    res.removeListener('finish', release);
    res.removeListener('close', close);
  };
  const close = () => {
    if (released) return;
    if (!res.writableFinished) abortedBeforeFinish131++;
    release();
  };
  res.once('finish', release);
  res.once('close', close);

  let state;
  try {
    state = await readDataGeneration131();
  } catch {
    // Never disclose/log provider errors, request payloads, identities or secrets.
    unavailable131(res);
    return;
  }
  if (state.maintenance) {
    unavailable131(res);
    return;
  }
  next();
};
