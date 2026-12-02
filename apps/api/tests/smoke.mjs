import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { setTimeout as pause } from 'node:timers/promises';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { connectDatabase } from '../dist/config/database.js';
import { seedZones } from '../dist/modules/zones/zones.seed.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import sharp from 'sharp';

// Base aislada y secretos efímeros: nunca modificar la base real para un smoke.
const dbName = 'marketnear_test_' + process.pid + '_' + randomBytes(6).toString('hex');
const testUri = new URL(process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/marketnear_test');
assert.equal(testUri.protocol, 'mongodb:');
assert.ok(['localhost', '127.0.0.1'].includes(testUri.hostname));
assert.equal(testUri.pathname, '/marketnear_test');
testUri.pathname = '/' + dbName;
const portProbe = createServer();
portProbe.listen(0, '127.0.0.1');
await once(portProbe, 'listening');
const address = portProbe.address();
const port = address.port;
await new Promise(resolve => portProbe.close(resolve));
const storageRoot = await mkdtemp(join(tmpdir(), 'marketnear-smoke-'));
const child = spawn(process.execPath, [fileURLToPath(new URL('../dist/server.js', import.meta.url))], {
  cwd: new URL('../', import.meta.url),
  env: {
    ...process.env, NODE_ENV: 'development', HOST: '127.0.0.1', PORT: String(port),
    MONGODB_URI: testUri.toString(), SMTP_USER: '', SMTP_PASS: '',
    UPLOAD_ROOT: storageRoot,
    OTP_SECRET: randomBytes(32).toString('hex'), JWT_SECRET: randomBytes(32).toString('hex'),
  },
  windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
child.stdout.on('data', chunk => { output += chunk.toString(); });
child.stderr.on('data', () => {}); // Nunca reenviar OTP, tokens ni salida interna.
const base = 'http://127.0.0.1:' + port;
const started = performance.now();
let observer;
let observed = '';
let observerFailed = false;
async function stopObserver() {
  if (observer?.pid && observer.exitCode === null && observer.signalCode === null) {
    const ended = once(observer, 'exit');
    observer.kill();
    await ended;
  }
}
async function awaitObserved(text) {
  for (let i = 0; i < 120; i++) {
    if (observed.includes(text)) return;
    if (observerFailed || observer.exitCode !== null) break;
    await pause(100);
  }
  assert.fail('El observador de PowerShell no recibió el cambio esperado.');
}
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) throw new Error('El servidor terminó antes de iniciar.');
    try {
      if ((await fetch(base + '/ready')).status === 200) { ready = true; break; }
    } catch {}
    await pause(100);
  }
  assert.ok(ready, 'Servidor disponible en menos de ocho segundos');
  const seeded = await connectDatabase(testUri.toString());
  try {
    await seedZones(seeded.models);
    await seedZones(seeded.models);
  } finally { await seeded.connection.close(); }
  const zonesResponse = await fetch(base + '/api/zones');
  assert.equal(zonesResponse.status, 200);
  const catalog = await zonesResponse.json();
  assert.equal(catalog.zones.length, 4);
  for (const zone of catalog.zones) {
    assert.deepEqual(Object.keys(zone).sort(), ['id', 'municipality', 'name']);
  }
  const email = 'smoke@example.com';
  const post = (path, body) => fetch(base + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const issued = await post('/api/auth/register', { email, password: 'Clave de pruebas 2026' });
  assert.equal(issued.status, 202);
  const otp = output.match(/OTP para smoke@example.com: ([0-9]{6})/)?.[1];
  assert.ok(otp, 'Código de desarrollo capturado sin publicarlo');
  const verified = await post('/api/auth/verify-email', { email, code: otp });
  assert.equal(verified.status, 200);
  const session = await verified.json();
  const me = await fetch(base + '/api/me', { headers: { Authorization: 'Bearer ' + session.accessToken } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.email, email);
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.accessToken };
  const saved = await fetch(base + '/api/me', {
    method: 'PATCH', headers,
    body: JSON.stringify({ name: 'Usuario de prueba', zoneId: catalog.zones[0].id }),
  });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).user.zoneId, catalog.zones[0].id);
  const renamed = await fetch(base + '/api/me', {
    method: 'PATCH', headers, body: JSON.stringify({ name: 'Nombre actualizado' }),
  });
  assert.equal(renamed.status, 200);
  const ownProfile = await fetch(base + '/api/me', { headers });
  const ownUser = (await ownProfile.json()).user;
  assert.equal(ownUser.name, 'Nombre actualizado');
  assert.equal(ownUser.zoneId, catalog.zones[0].id);
  assert.equal(JSON.stringify(ownUser).includes('coordinates'), false);
  const published = await fetch(base + '/api/listings', {
    method: 'POST', headers,
    body: JSON.stringify({ type: 'articulo', category: 'hogar', title: 'Mesa de prueba',
      description: 'Mesa de prueba para comprobar el recorrido completo.', price: 250 }),
  });
  assert.equal(published.status, 201);
  const listing = (await published.json()).listing;
  assert.equal(listing.distanceBucket, '<1km');
  const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#ddaa44' } }).png().toBuffer();
  const form = new FormData();
  form.append('images', new Blob([png], { type: 'image/png' }), 'test.png');
  const uploaded = await fetch(base + '/api/listings/' + listing.id + '/images', {
    method: 'POST', headers: { Authorization: 'Bearer ' + session.accessToken }, body: form,
  });
  assert.equal(uploaded.status, 201);
  const imageUrl = (await uploaded.json()).listing.images[0];
  const rendered = await fetch(base + imageUrl);
  assert.equal(rendered.status, 200);
  assert.equal((await sharp(Buffer.from(await rendered.arrayBuffer())).metadata()).format, 'webp');
  const feed = await fetch(base + '/api/listings?category=hogar&distance=%3C1km&limit=1', { headers });
  assert.equal(feed.status, 200);
  const page = await feed.json();
  assert.equal(page.items[0].id, listing.id);
  assert.equal(JSON.stringify(page).includes('coordinates'), false);
  const edited = await fetch(base + '/api/listings/' + listing.id, {
    method: 'PATCH', headers, body: JSON.stringify({ price: 0 }),
  });
  assert.equal(edited.status, 200);
  assert.equal((await edited.json()).listing.price, 0);
  const buyerEmail = 'smoke-buyer@example.com';
  assert.equal((await post('/api/auth/register', { email: buyerEmail, password: 'Clave de pruebas 2026' })).status, 202);
  const buyerCode = output.match(/OTP para smoke-buyer@example.com: ([0-9]{6})/)?.[1];
  assert.ok(buyerCode);
  const buyerLogin = await post('/api/auth/verify-email', { email: buyerEmail, code: buyerCode });
  assert.equal(buyerLogin.status, 200);
  const buyerSession = await buyerLogin.json();
  const buyerHeaders = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + buyerSession.accessToken };
  assert.equal((await fetch(base + '/api/me', {
    method: 'PATCH', headers: buyerHeaders,
    body: JSON.stringify({ name: 'Comprador de prueba', zoneId: catalog.zones[0].id }),
  })).status, 200);
  const contact = await fetch(base + '/api/listings/' + listing.id + '/interactions', { method: 'POST', headers: buyerHeaders });
  assert.equal(contact.status, 201);
  const interactionId = (await contact.json()).interaction.id;
  const messagePath = base + '/api/interactions/' + interactionId + '/messages';
  const sent = await fetch(messagePath, {
    method: 'POST', headers: buyerHeaders, body: JSON.stringify({ text: 'Mensaje smoke' }),
  });
  assert.equal(sent.status, 201);
  const message = (await sent.json()).message;
  const firstPoll = await fetch(messagePath, { headers });
  assert.equal(firstPoll.status, 200);
  const changes = await firstPoll.json();
  assert.equal(changes.messages[0].text, 'Mensaje smoke');
  // Ejecutar el observador real; ExecutionPolicy solo afecta a este proceso de prueba.
  const shell = process.platform === 'win32' ? 'powershell.exe' : 'pwsh';
  observer = spawn(shell, [
    '-NoProfile', ...(process.platform === 'win32' ? ['-ExecutionPolicy', 'Bypass'] : []),
    '-File', fileURLToPath(new URL('../../../scripts/watch-chat.ps1', import.meta.url)),
    '-InteractionId', interactionId, '-Token', session.accessToken, '-BaseUrl', base,
  ], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  observer.on('error', () => { observerFailed = true; });
  observer.stdout.on('data', chunk => { observed += chunk.toString(); });
  observer.stderr.on('data', () => {});
  await awaitObserved('Mensaje smoke');
  assert.equal((await fetch(base + '/api/messages/' + message.id, { method: 'DELETE', headers: buyerHeaders })).status, 204);
  const delta = await fetch(messagePath + '?after=' + encodeURIComponent(changes.nextAfter) + '&epoch=' + changes.epoch, { headers });
  assert.equal(delta.status, 200);
  assert.equal((await delta.json()).messages[0].text, null);
  await awaitObserved('[Mensaje eliminado]');
  await stopObserver();
  const completed = await fetch(base + '/api/interactions/' + interactionId + '/complete', { method: 'PATCH', headers });
  assert.equal(completed.status, 200);
  assert.equal((await completed.json()).interaction.status, 'completada');
  const reviewPath = base + '/api/interactions/' + interactionId + '/reviews';
  const reviewed = await fetch(reviewPath, {
    method: 'POST', headers: buyerHeaders, body: JSON.stringify({ rating: 5, comment: 'Buena atención' }),
  });
  assert.equal(reviewed.status, 201);
  const review = (await reviewed.json()).review;
  assert.equal(review.targetId, session.user.id);
  assert.equal(review.author.id, buyerSession.user.id);
  assert.equal('interactionId' in review, false);
  const sellerReview = await fetch(reviewPath, { method: 'POST', headers, body: JSON.stringify({ rating: 4 }) });
  assert.equal(sellerReview.status, 201);
  assert.equal((await sellerReview.json()).review.targetId, buyerSession.user.id);
  assert.equal((await fetch(reviewPath, {
    method: 'POST', headers: buyerHeaders, body: JSON.stringify({ rating: 5, comment: 'Buena atención' }),
  })).status, 200);
  assert.equal((await fetch(reviewPath, {
    method: 'POST', headers: buyerHeaders, body: JSON.stringify({ rating: 1 }),
  })).status, 409);
  const reportPath = base + '/api/listings/' + listing.id + '/reports';
  const reported = await fetch(reportPath, {
    method: 'POST', headers: buyerHeaders, body: JSON.stringify({ reason: 'spam' }),
  });
  assert.equal(reported.status, 201);
  assert.deepEqual(await reported.json(), { message: 'Reporte recibido.' });
  assert.equal((await fetch(base + '/api/listings/' + listing.id, { headers })).status, 200);
  const removed = await fetch(base + '/api/listings/' + listing.id, { method: 'DELETE', headers });
  assert.equal(removed.status, 204);
  assert.equal((await fetch(base + '/api/listings/' + listing.id, { headers })).status, 404);
  assert.equal((await fetch(base + imageUrl)).status, 404);
  const ownChats = await fetch(base + '/api/interactions', { headers: buyerHeaders });
  const chatList = await ownChats.json();
  assert.equal(chatList.items[0].id, interactionId);
  assert.equal(chatList.items[0].listingAvailable, false);
  const retained = await fetch(messagePath, { headers: buyerHeaders });
  assert.equal(retained.status, 200);
  assert.equal((await retained.json()).messages[0].text, null);
  const receivedReviews = await fetch(base + '/api/users/' + session.user.id + '/reviews?limit=1', { headers: buyerHeaders });
  assert.equal(receivedReviews.status, 200);
  const reputation = await receivedReviews.json();
  assert.deepEqual(reputation.summary, { count: 1, averageRating: 5 });
  assert.equal(reputation.items[0].id, review.id);
  for (const field of ['email', 'zoneId', 'coordinates', 'interactionId', 'listingId']) assert.equal(JSON.stringify(reputation).includes(field), false);
  assert.equal((await fetch(reportPath, {
    method: 'POST', headers: buyerHeaders, body: JSON.stringify({ reason: 'fraude' }),
  })).status, 200);
  assert.equal((await fetch(reportPath, { headers })).status, 404);
  const noSession = await fetch(base + '/api/me', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Sin sesión', zoneId: catalog.zones[0].id }),
  });
  assert.equal(noSession.status, 401);
  assert.equal((await post('/api/auth/verify-email', { email, code: otp })).status, 401);
  assert.equal((await fetch(base + '/api/me')).status, 401);
  console.log('Smoke OK: fases1-5, dos participantes, chat/observador real, reseñas bilaterales, reputación, reportes privados y persistencia.');
  console.log('Duración: ' + Math.round(performance.now() - started) + ' ms. Sin credenciales mostradas.');
} finally {
  await stopObserver();
  if (child.exitCode === null) {
    const exited = once(child, 'exit');
    child.kill();
    await exited;
  }
  const connection = await mongoose.createConnection(testUri.toString(), { serverSelectionTimeoutMS: 3000 }).asPromise();
  try {
    assert.equal(connection.name, dbName);
    assert.match(connection.name, /^marketnear_test_\d+_[a-f0-9]+$/);
    await connection.dropDatabase();
  } finally { await connection.close(); }
  const target = resolve(storageRoot);
  if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('marketnear-smoke-')) throw new Error('Ruta temporal inválida.');
  await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
