import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import sharp from 'sharp';
import { harness } from '../../api/tests/helpers.js';
import { actor, listingBody } from '../../api/tests/listing-fixtures.js';
import { seedZones } from '../../api/src/modules/zones/zones.seed.js';

// Solo QA: harness crea y elimina su propia DB/directorio temporal.
const h = await harness();
let apiServer: ReturnType<typeof h.app.listen> | undefined;
let web: Awaited<ReturnType<typeof createServer>> | undefined;
let closing = false;
async function close(status = 0) {
  if (closing) return; closing = true;
  await web?.close();
  if (apiServer) await new Promise<void>(resolve => apiServer!.close(() => resolve()));
  await h.close(); process.exit(status);
}
try {
  await seedZones(h.models);
  const zone = (await h.models.Zone.findOne().lean())!._id.toString();
  const seller = await actor(h, 'web-seller@example.com', zone);
  await actor(h, 'web-buyer@example.com', zone);
  const svg = '<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg"><rect width="800" height="600" fill="#e8dfcf"/><ellipse cx="400" cy="510" rx="220" ry="32" fill="#d6cbb7"/><path d="M260 295v210m280-210v210M280 300V120h240v180" fill="none" stroke="#866543" stroke-width="23"/><rect x="235" y="290" width="330" height="42" rx="8" fill="#b18c5b"/><path d="M300 150h200m-200 50h200m-200 50h200" stroke="#b18c5b" stroke-width="14"/><text x="40" y="555" fill="#9b8a70" font-size="14" font-family="sans-serif">FOTO SINTÉTICA · SOLO PRUEBAS</text></svg>';
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  for (const [title, category, price] of [['Silla de madera · prueba', 'hogar', 450], ['Lámpara de lectura · prueba', 'hogar', 280], ['Ayuda con tu computadora · prueba', 'tecnologia', null]] as const) {
    const listed = await request(h.app).post('/api/listings').set('Authorization', seller.header)
      .send({ ...listingBody, title, category, price, type: price === null ? 'servicio' : 'articulo' }).expect(201);
    if (title.startsWith('Silla')) await request(h.app).post('/api/listings/' + listed.body.listing.id + '/images')
      .set('Authorization', seller.header).attach('images', png, { filename: 'qa.png', contentType: 'image/png' }).expect(201);
  }
  apiServer = h.app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => apiServer!.once('listening', resolve));
  const address = apiServer.address(); if (!address || typeof address === 'string') throw Error('Puerto QA no disponible.');
  const target = 'http://127.0.0.1:' + address.port;
  web = await createServer({
    configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy: { '/api': { target }, '/uploads': { target } } },
  });
  await web.listen();
  const probe = await fetch('http://127.0.0.1:5173', { signal: AbortSignal.timeout(5000) });
  if (!probe.ok) throw Error('Vista previa QA no responde.');
  console.log('QA temporal lista: http://127.0.0.1:5173 · cuentas web-seller@example.com / web-buyer@example.com. Sin tokens ni códigos mostrados.');
  const expiry = setTimeout(() => { void close(); }, 5 * 60_000);
  expiry.unref();
  process.stdin.resume();
  process.stdin.on('data', chunk => { if (chunk.toString().trim() === 'stop') void close(); });
  process.stdin.on('end', () => void close());
  process.on('SIGINT', () => void close()); process.on('SIGTERM', () => void close());
} catch (error) {
  console.error('No se pudo preparar QA local:', error instanceof Error ? error.message : 'Error de entorno.');
  await close(1);
}
