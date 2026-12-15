import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express from 'express';
import translateHandler from './api/translate.ts';
import ogHandler from './api/og.ts';
import publicHandler from './api/public.ts';
import icsHandler from './api/ics.ts';

const BOT_UA = /facebookexternalhit|Facebot|Viber|WhatsApp|Twitterbot|Telegram|Discordbot|LinkedInBot|facebookcatalog|Line|Slackbot/i;
const SKIP_OG_PREFIXES = ['/api', '/assets', '/p/'];
const SKIP_OG_PATHS = new Set(['/', '/create', '/dashboard', '/admin', '/terms', '/privacy', '/cookies', '/legal', '/faq']);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';
  const rootDir = import.meta.dirname;
  const distDir = path.resolve(rootDir, 'dist');

  app.use(express.json({ limit: '1mb' }));

  app.all('/api/translate', async (req, res) => {
    await translateHandler(req, res);
  });

  app.all('/api/public', async (req, res) => {
    await publicHandler(req, res);
  });

  app.get('/api/ics', async (req, res) => {
    await icsHandler(req, res);
  });

  app.get('/api/og', async (req, res) => {
    const queryPath = typeof req.query.path === 'string' ? req.query.path : '/';
    await ogHandler({ query: { path: queryPath }, headers: req.headers }, res);
  });

  app.use(async (req, res, next) => {
    if (req.method !== 'GET') return next();
    const userAgent = req.headers['user-agent'] || '';
    if (!BOT_UA.test(userAgent)) return next();
    if (
      SKIP_OG_PATHS.has(req.path) ||
      SKIP_OG_PREFIXES.some((prefix) => req.path.startsWith(prefix))
    ) {
      return next();
    }
    await ogHandler({ query: { path: req.path }, headers: req.headers }, res);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
