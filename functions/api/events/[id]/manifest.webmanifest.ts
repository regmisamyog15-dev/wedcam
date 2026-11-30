import { errorResponse, SECURITY_HEADERS } from '../../../lib/security';
import { verifyGuestToken } from '../../../lib/crypto';
import { Env, EventRow } from '../../../lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();

  if (!event) {
    return errorResponse('Event not found', 404);
  }

  const url = new URL(request.url);
  const installToken = url.searchParams.get('it') || '';
  let validInstallToken = '';

  if (installToken) {
    const verified = await verifyGuestToken(installToken, event.token_secret, eventId);
    if (verified) {
      validInstallToken = installToken;
    }
  }

  const shortBase = event.couple_names.replace(/[&<>"]/g, '').trim();
  const shortName = (shortBase.slice(0, 12) || 'WedCam').trim();
  const startUrl = validInstallToken
    ? `/e/${eventId}/camera?it=${encodeURIComponent(validInstallToken)}`
    : `/e/${eventId}/camera`;

  const manifest = {
    id: `/e/${eventId}/`,
    name: `${event.couple_names} Wedding Camera`,
    short_name: shortName,
    description: `Instant Wedding Camera & Shared Gallery for ${event.couple_names}`,
    scope: `/e/${eventId}/`,
    start_url: startUrl,
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0A0A0A',
    theme_color: '#FAF9F6',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ]
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...SECURITY_HEADERS
    }
  });
};
