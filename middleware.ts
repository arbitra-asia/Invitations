const BOT = /facebookexternalhit|Facebot|Viber|WhatsApp|Twitterbot|Telegram|Discordbot|LinkedInBot|facebookcatalog|Line|Slackbot/i;
const SKIP_PATHS = new Set(['/', '/create', '/dashboard', '/admin', '/terms', '/privacy', '/cookies', '/legal', '/faq']);

export default async function middleware(request: Request) {
  const userAgent = request.headers.get('user-agent') || '';
  if (!BOT.test(userAgent)) return;
  const url = new URL(request.url);
  if (
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/assets') ||
    url.pathname.startsWith('/p/') ||
    SKIP_PATHS.has(url.pathname)
  ) {
    return;
  }
  const og = new URL('/api/og', url.origin);
  og.searchParams.set('path', url.pathname);
  return fetch(og.toString(), {
    headers: {
      'x-forwarded-host': url.host,
      'x-forwarded-proto': url.protocol.replace(':', ''),
    },
  });
}
