import { SECURITY_HEADERS, errorResponse } from './lib/security';
import { Env } from './lib/types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request } = context;
  const url = new URL(request.url);

  // CSRF check on mutating API calls
  if (url.pathname.startsWith('/api/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    const origin = request.headers.get('Origin');
    if (origin) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== url.host) {
          return errorResponse('CSRF origin mismatch', 403, 'CSRF_FORBIDDEN');
        }
      } catch {
        return errorResponse('Invalid Origin header', 403, 'CSRF_FORBIDDEN');
      }
    }
  }

  try {
    const response = await context.next();
    const newHeaders = new Headers(response.headers);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (!newHeaders.has(k)) {
        newHeaders.set(k, v);
      }
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Internal server error';
    return errorResponse(msg, 500, 'INTERNAL_ERROR');
  }
};
