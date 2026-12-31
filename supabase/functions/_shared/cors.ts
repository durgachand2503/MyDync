/**
 * Shared CORS helper for Supabase Edge Functions.
 * Uses strict ALLOWED_ORIGIN allowlist when configured (comma-separated).
 */
export function buildCorsHeaders(
  req: Request,
  methods = 'POST, OPTIONS',
  allowWildcardFallback = false,
): Record<string, string> {
  const allowedRaw = Deno.env.get('ALLOWED_ORIGIN') ?? '';
  const allowedList = allowedRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const reqOrigin = req.headers.get('Origin') ?? '';

  let allowOrigin = '';
  if (reqOrigin && allowedList.includes(reqOrigin)) {
    allowOrigin = reqOrigin;
  } else if (allowedList.length > 0) {
    allowOrigin = allowedList[0];
  } else if (allowWildcardFallback) {
    allowOrigin = '*';
  }

  return {
    ...(allowOrigin ? { 'Access-Control-Allow-Origin': allowOrigin } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': methods,
    Vary: 'Origin',
  };
}
