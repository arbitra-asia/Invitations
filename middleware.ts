import { CRAWLER_UA, SKIP_OG_PATHS, SKIP_OG_PREFIXES } from './shared/crawler';

export default async function middleware(request: Request) {
  const userAgent = request.headers.get('user-agent') || '';
  if (!CRAWLER_UA.test(userAgent)) return;
  const url = new URL(request.url);
  if (
    SKIP_OG_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
    SKIP_OG_PATHS.has(url.pathname)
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
