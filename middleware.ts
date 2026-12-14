const BOT = /facebookexternalhit|Facebot|Viber|WhatsApp|Twitterbot|TelegramBot|Slackbot/i;

export default async function middleware(request: Request) {
  const userAgent = request.headers.get('user-agent') || '';
  if (!BOT.test(userAgent)) return;
  const url = new URL(request.url);
  if (
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/assets') ||
    url.pathname === '/' ||
    url.pathname === '/create' ||
    url.pathname === '/dashboard' ||
    url.pathname === '/admin'
  ) {
    return;
  }
  const og = new URL('/api/og', url.origin);
  og.searchParams.set('path', url.pathname);
  return fetch(og.toString());
}
