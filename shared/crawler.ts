/** Social + search crawlers that should receive OG HTML instead of the SPA shell. */
export const CRAWLER_UA =
  /facebookexternalhit|Facebot|Viber|WhatsApp|Twitterbot|Telegram|Discordbot|LinkedInBot|facebookcatalog|Line|Slackbot|Googlebot|bingbot|Applebot|Pinterest|Baiduspider|DuckDuckBot|Slurp|YandexBot/i;

export const SKIP_OG_PATHS = new Set([
  '/',
  '/create',
  '/dashboard',
  '/admin',
  '/terms',
  '/privacy',
  '/cookies',
  '/legal',
  '/faq',
]);

export const SKIP_OG_PREFIXES = ['/api', '/assets', '/p/'];
