import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { JSDOM } from 'jsdom';
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://127.0.0.1:5173' });
for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
  HTMLElement: dom.window.HTMLElement, HTMLDialogElement: dom.window.HTMLDialogElement, MutationObserver: dom.window.MutationObserver,
  IS_REACT_ACT_ENVIRONMENT: true })) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
dom.window.scrollTo = () => {};
dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; };
const { render, cleanup, fireEvent, waitFor, act } = await import('@testing-library/react');
const { App } = await import('../src/App.js');
const { SessionStore } = await import('../src/lib/session.js');
const { ApiClient } = await import('../src/lib/api.js');
const userId = 'a'.repeat(24), zoneId = 'b'.repeat(24), listingId = 'c'.repeat(24);
const user = { id: userId, email: 'test@example.com', name: null as string | null, zoneId: null as string | null,
  emailVerified: true as const, createdAt: '2026-10-20T12:00:00.000Z' };
const zones = { zones: [{ id: zoneId, name: 'Huauchinango Centro', municipality: 'Huauchinango' }] };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
afterEach(() => { cleanup(); dom.window.sessionStorage.clear(); dom.window.location.hash = ''; });
test('acceso real de componentes exige perfil, guarda y muestra vacío honesto; salida limpia', async () => {
  const session = new SessionStore(dom.window.sessionStorage);
  let savedUser = { ...user }; let verifyCount = 0;
  const api = new ApiClient(session, async (url, init) => {
    if (url === '/api/auth/request-otp') return json({ message: 'Si el correo es válido, recibirás un código de acceso.' }, 202);
    if (url === '/api/auth/verify-otp') { verifyCount++; return json({ user: savedUser, accessToken: 'test-token', tokenType: 'Bearer', expiresIn: 604800 }); }
    if (url === '/api/zones') return json(zones);
    if (url === '/api/me' && init?.method === 'PATCH') { savedUser = { ...savedUser, name: 'María', zoneId }; return json({ user: savedUser }); }
    if (url === '/api/me') return json({ user: savedUser });
    if (String(url).startsWith('/api/listings?')) return json({ items: [], nextCursor: null });
    throw Error('unexpected request ' + url);
  });
  const view = render(<App session={session} client={api}/>);
  fireEvent.change(view.getByLabelText('Correo electrónico'), { target: { value: 'test@example.com' } });
  fireEvent.click(view.getByRole('button', { name: 'Recibir código' }));
  await view.findByLabelText('Código de 6 dígitos');
  fireEvent.change(view.getByLabelText('Código de 6 dígitos'), { target: { value: '000001' } });
  fireEvent.click(view.getByRole('button', { name: 'Entrar a MarketNear' }));
  await view.findByRole('heading', { name: 'Primero, hagamos comunidad' });
  fireEvent.change(view.getByLabelText('Nombre'), { target: { value: 'María' } });
  fireEvent.change(view.getByLabelText('Tu zona'), { target: { value: zoneId } });
  fireEvent.click(view.getByRole('button', { name: 'Guardar y explorar' }));
  await view.findByRole('heading', { name: 'Tu comunidad empieza contigo' });
  assert.equal(verifyCount, 1);
  assert.equal(session.token, 'test-token');
  fireEvent.click(view.getByRole('button', { name: 'Cerrar sesión' }));
  await view.findByLabelText('Correo electrónico');
  assert.equal(session.token, null);
  assert.equal(view.queryByText('María'), null);
});
test('guardar publicación con fallo de foto permite editar misma ID sin recrearla', async () => {
  dom.window.location.hash = '/publicar';
  const session = new SessionStore(dom.window.sessionStorage); session.set('test-token');
  let creates = 0;
  const listing = { id: listingId, sellerId: userId, sellerName: 'María', type: 'articulo', category: 'hogar',
    title: 'Mesa local', description: 'Una mesa de madera local.', price: 0, images: [], zoneName: 'Huauchinango Centro',
    distanceBucket: '<1km', status: 'activa', createdAt: user.createdAt };
  const api = new ApiClient(session, async (url, init) => {
    if (url === '/api/me') return json({ user: { ...user, name: 'María', zoneId } });
    if (url === '/api/zones') return json(zones);
    if (url === '/api/listings' && init?.method === 'POST') { creates++; return json({ listing }, 201); }
    if (url === '/api/listings/' + listingId + '/images') return json({ error: { code: 'IMAGE_ERROR', message: 'Foto no válida.' } }, 400);
    if (url === '/api/listings/' + listingId) return json({ listing });
    throw Error('unexpected request ' + url);
  });
  const view = render(<App session={session} client={api}/>);
  await view.findByLabelText('Título');
  fireEvent.change(view.getByLabelText('Título'), { target: { value: listing.title } });
  fireEvent.change(view.getByLabelText('Descripción'), { target: { value: listing.description } });
  fireEvent.change(view.getByLabelText('Precio en MXN'), { target: { value: '0' } });
  fireEvent.change(view.getByLabelText('Fotos'), { target: { files: [new File(['png'], 'photo.png', { type: 'image/png' })] } });
  fireEvent.click(view.getByRole('button', { name: 'Publicar ahora' }));
  await view.findByText(/publicación se guardó/i);
  assert.equal(creates, 1);
  assert.ok(view.getByRole('link', { name: 'Continuar editando fotos' }).getAttribute('href')?.includes(listingId));
  assert.equal(view.queryByRole('button', { name: 'Publicar ahora' }), null);
});
test('arranque con red caída conserva token y ofrece reintentar;401 elimina sesión', async () => {
  const session = new SessionStore(dom.window.sessionStorage); session.set('test-token');
  let fail = true;
  const api = new ApiClient(session, async url => {
    if (url === '/api/zones') return json(zones);
    if (fail) throw Error('offline');
    return json({ error: { code: 'UNAUTHORIZED', message: 'Autenticación requerida.' } }, 401);
  });
  const view = render(<App session={session} client={api}/>);
  await view.findByRole('button', { name: 'Volver a intentar' });
  assert.equal(session.token, 'test-token');
  fail = false; fireEvent.click(view.getByRole('button', { name: 'Volver a intentar' }));
  await view.findByLabelText('Correo electrónico');
  await waitFor(() => assert.equal(session.token, null));
});

test('UI con API/Mongo reales: dos cuentas, foto/edición, chat/borrado, completar/reseñar/reportar', async () => {
  const { harness } = await import('../../api/tests/helpers.js');
  const { actor, listingBody } = await import('../../api/tests/listing-fixtures.js');
  const { seedZones } = await import('../../api/src/modules/zones/zones.seed.js');
  const { default: request } = await import('supertest');
  const { default: sharp } = await import('sharp');
  const h = await harness(); let server: ReturnType<typeof h.app.listen> | undefined;
  let view: ReturnType<typeof render> | undefined;
  try {
    await seedZones(h.models);
    const zone = (await h.models.Zone.findOne().lean())!._id.toString();
    const seller = await actor(h, 'seller-ui@example.com', zone);
    const posted = await request(h.app).post('/api/listings').set('Authorization', seller.header).send(listingBody).expect(201);
    const sellerListing = posted.body.listing.id as string;
    server = h.app.listen(0, '127.0.0.1');
    await new Promise<void>(resolve => server!.once('listening', resolve));
    const address = server.address(); assert.ok(address && typeof address !== 'string');
    const base = 'http://127.0.0.1:' + address.port;
    function newStore() {
      const disk = new Map<string, string>();
      return new SessionStore({ getItem: k => disk.get(k) ?? null, setItem: (k, v) => { disk.set(k, v); }, removeItem: k => { disk.delete(k); } });
    }
    const buyerStore = newStore(), sellerStore = newStore();
    const client = (store: InstanceType<typeof SessionStore>) => new ApiClient(store, (url, init) => fetch(base + String(url), init));
    const go = async (path: string) => { await act(async () => { dom.window.location.hash = '/' + path; }); };
    async function login(store: InstanceType<typeof SessionStore>, email: string) {
      view?.unmount(); view = render(<App session={store} client={client(store)}/>);
      fireEvent.change(view.getByLabelText('Correo electrónico'), { target: { value: email } });
      fireEvent.click(view.getByRole('button', { name: 'Recibir código' }));
      await view.findByLabelText('Código de 6 dígitos');
      fireEvent.change(view.getByLabelText('Código de 6 dígitos'), { target: { value: h.codes.get(email)! } });
      fireEvent.click(view.getByRole('button', { name: 'Entrar a MarketNear' }));
    }
    await login(buyerStore, 'buyer-ui@example.com');
    await view!.findByRole('heading', { name: 'Primero, hagamos comunidad' });
    fireEvent.change(view!.getByLabelText('Nombre'), { target: { value: 'Compradora UI' } });
    fireEvent.change(view!.getByLabelText('Tu zona'), { target: { value: zone } });
    fireEvent.click(view!.getByRole('button', { name: 'Guardar y explorar' }));
    await view!.findByRole('heading', { name: 'Descubre lo bueno de cerca.' });
    await go('publicar'); await view!.findByLabelText('Título');
    fireEvent.change(view!.getByLabelText('Título'), { target: { value: 'Banco de prueba UI' } });
    fireEvent.change(view!.getByLabelText('Descripción'), { target: { value: 'Un banco de prueba con foto real sintética.' } });
    fireEvent.change(view!.getByLabelText('Precio en MXN'), { target: { value: '100' } });
    const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#aabb77' } }).png().toBuffer();
    const file = new File([new Uint8Array(png)], 'test.png', { type: 'image/png' });
    fireEvent.change(view!.getByLabelText('Fotos'), { target: { files: [file] } });
    fireEvent.click(view!.getByRole('button', { name: 'Publicar ahora' }));
    await view!.findByRole('heading', { name: 'Banco de prueba UI' }, { timeout: 5000 });
    const ownId = dom.window.location.hash.split('/').at(-1)!;
    assert.equal((await h.models.Listing.findById(ownId).lean())!.images.length, 1);
    await go('editar/' + ownId); await view!.findByLabelText('Título');
    fireEvent.change(view!.getByLabelText('Precio en MXN'), { target: { value: '0' } });
    fireEvent.click(view!.getByRole('button', { name: 'Retirar foto guardada 1' }));
    fireEvent.click(view!.getByRole('button', { name: 'Guardar cambios' }));
    await view!.findByRole('heading', { name: 'Banco de prueba UI' });
    assert.equal((await h.models.Listing.findById(ownId).lean())!.price, 0);
    assert.equal((await h.models.Listing.findById(ownId).lean())!.images.length, 0);
    fireEvent.click(view!.getByRole('button', { name: 'Cerrar publicación' }));
    await view!.findByRole('button', { name: 'Reabrir publicación' });
    fireEvent.click(view!.getByRole('button', { name: 'Reabrir publicación' }));
    await view!.findByRole('button', { name: 'Cerrar publicación' });
    await go('publicaciones/' + sellerListing); await view!.findByRole('button', { name: 'Contactar al vendedor' });
    fireEvent.click(view!.getByRole('button', { name: 'Reportar publicación' }));
    await view!.findByRole('dialog');
    fireEvent.click(view!.getByRole('button', { name: 'Enviar reporte' }));
    await view!.findByText(/Reporte recibido/);
    fireEvent.click(view!.getByRole('button', { name: 'Contactar al vendedor' }));
    await view!.findByLabelText('Tu mensaje');
    fireEvent.change(view!.getByLabelText('Tu mensaje'), { target: { value: '<b>Hola desde UI</b>' } });
    fireEvent.click(view!.getByRole('button', { name: 'Enviar mensaje' }));
    await view!.findByText('<b>Hola desde UI</b>');
    assert.equal(view!.container.querySelector('.bubble b'), null);
    const interaction = dom.window.location.hash.split('/').at(-1)!;
    fireEvent.click(await view!.findByRole('button', { name: 'Eliminar' }));
    await view!.findByRole('button', { name: 'Eliminar mensaje' });
    fireEvent.click(view!.getByRole('button', { name: 'Eliminar mensaje' }));
    await view!.findByText('Mensaje eliminado');
    await go('explorar'); await login(sellerStore, 'seller-ui@example.com');
    await view!.findByRole('heading', { name: 'Descubre lo bueno de cerca.' });
    await go('chat/' + interaction); await view!.findByLabelText('Tu mensaje');
    await view!.findByText('Mensaje eliminado');
    fireEvent.click(view!.getByRole('button', { name: 'Completar interacción' }));
    await view!.findByRole('dialog');
    const confirmButtons = view!.getAllByRole('button', { name: 'Completar interacción' });
    fireEvent.click(confirmButtons.at(-1)!);
    await view!.findByLabelText('Calificación');
    fireEvent.click(view!.getByRole('button', { name: 'Guardar reseña' }));
    await view!.findByText(/Tu reseña está guardada/);
    view!.unmount(); view = render(<App session={buyerStore} client={client(buyerStore)}/>);
    await view!.findByLabelText('Calificación');
    fireEvent.change(view!.getByLabelText('Comentario (opcional)'), { target: { value: 'Buena experiencia de prueba.' } });
    fireEvent.click(view!.getByRole('button', { name: 'Guardar reseña' }));
    await view!.findByText(/Tu reseña está guardada/);
    await go('resenas/' + seller.user.id);
    await view!.findByText('Buena experiencia de prueba.');
    assert.equal(await h.models.Review.countDocuments(), 2);
    assert.equal(await h.models.Report.countDocuments(), 1);
  } finally {
    view?.unmount();
    if (server) await new Promise<void>(resolve => server!.close(() => resolve()));
    await h.close();
  }
});
