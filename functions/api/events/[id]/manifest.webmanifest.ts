import { errorResponse, SECURITY_HEADERS } from '../../../lib/security';
import { verifyGuestToken } from '../../../lib/crypto';
import { findEventByIdOrSlug, getEventRouteKey } from '../../../lib/eventLookup';
import { Env } from '../../../lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const rawId = String(params.id || '');
  const event = await findEventByIdOrSlug(env, rawId);

  if (!event) {
    return errorResponse('Event not found', 404);
  }
  const eventId = event.id;
  const isLegacyPath = rawId === event.id;
  const routePrefix = isLegacyPath ? `/e/${event.id}` : `/w/${getEventRouteKey(event)}`;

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
    ? `${routePrefix}/camera?it=${encodeURIComponent(validInstallToken)}`
    : `${routePrefix}/camera`;

  const manifest = {
    id: `${routePrefix}/`,
    name: `${event.couple_names} Wedding Camera`,
    short_name: shortName,
    description: `Instant Wedding Camera & Shared Gallery for ${event.couple_names}`,
    scope: `${routePrefix}/`,
    start_url: startUrl,
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0A0A0A',
    theme_color: '#FAF9F6',
    icons: [
      {
        src: '/icons/icon-192.png?v=2',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icons/icon-512.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icons/icon-maskable-512.png?v=2',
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
