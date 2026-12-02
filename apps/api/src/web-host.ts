import express from 'express';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Only the built public directory is exposed. API and upload misses keep JSON 404s.
export function webHost(root: string) {
  const directory = resolve(root);
  const index = readFileSync(resolve(directory, 'index.html'));
  const router = express.Router();
  router.use((req, _res, next) => {
    if (['/api', '/uploads', '/health', '/ready'].some(prefix => req.path === prefix || req.path.startsWith(prefix + '/'))) return next('router');
    next();
  });
  router.get('/', (_req, res) => { res.set('Cache-Control', 'no-cache').type('html').send(index); });
  router.use(express.static(directory, {
    dotfiles: 'deny', index: false, redirect: false,
    setHeaders(res, file) {
      res.setHeader('Cache-Control', /[/\\]assets[/\\]/.test(file) ? 'public, max-age=31536000, immutable' : 'no-cache');
    },
  }));
  return router;
}
