import assert from 'node:assert/strict';
import { once } from 'node:events';
import sharp from 'sharp';
import {
  requestOtpResponseSchema, verifyOtpResponseSchema, meResponseSchema, zonesResponseSchema,
  listingResponseSchema, listingFeedResponseSchema, interactionResponseSchema, interactionsResponseSchema,
  messageResponseSchema, messagesResponseSchema,
} from '@marketnear/shared';
import { harness } from '../../api/tests/helpers.js';
import { seedZones } from '../../api/src/modules/zones/zones.seed.js';
import { Api } from '../src/api';

async function smoke() {
  const h = await harness();
  const server = h.app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Puerto de pruebas no disponible.');
    const origin = 'http://127.0.0.1:' + address.port;
    await seedZones(h.models);
    async function login(email: string, name: string) {
      let token: string | null = null;
      const api = new Api(origin, () => token, () => { token = null; });
      await api.request('/auth/request-otp', requestOtpResponseSchema, { method: 'POST', json: { email } });
      token = (await api.request('/auth/verify-otp', verifyOtpResponseSchema,
        { method: 'POST', json: { email, code: h.codes.get(email) } })).accessToken;
      const { zones } = await api.request('/zones', zonesResponseSchema);
      const zoneId = zones[0]!.id;
      const { user } = await api.request('/me', meResponseSchema, { method: 'PATCH', json: { name, zoneId } });
      return { api, user };
    }
    const seller = await login('android-seller@example.test', 'Vendedor Android');
    const buyer = await login('android-buyer@example.test', 'Comprador Android');
    const { listing } = await seller.api.request('/listings', listingResponseSchema, { method: 'POST', json: {
      title: 'Banco Android', description: 'Publicación temporal de prueba.', type: 'articulo', category: 'hogar', price: 0,
    } });
    const png = await sharp({ create: { width: 32, height: 32, channels: 3, background: '#2474ce' } }).png().toBuffer();
    const form = new FormData();
    form.append('images', new File([new Uint8Array(png)], 'foto.png', { type: 'image/png' }));
    const photo = await seller.api.request('/listings/' + listing.id + '/images', listingResponseSchema, { method: 'POST', form });
    assert.equal(photo.listing.images.length, 1);
    assert.ok((await fetch(origin + photo.listing.images[0])).ok);
    await seller.api.request('/listings/' + listing.id, listingResponseSchema, { method: 'PATCH', json: { title: 'Banco Android editado' } });
    const feed = await buyer.api.request('/listings?limit=15&q=Banco', listingFeedResponseSchema);
    assert.equal(feed.items[0]?.title, 'Banco Android editado');
    assert.equal(feed.items[0]?.distanceBucket, '<1km');
    const contact = await buyer.api.request('/listings/' + listing.id + '/interactions', interactionResponseSchema, { method: 'POST' });
    const inbox = await seller.api.request('/interactions?limit=20', interactionsResponseSchema);
    assert.equal(inbox.items[0]?.id, contact.interaction.id);
    const path = '/interactions/' + contact.interaction.id + '/messages';
    const before = await seller.api.request(path, messagesResponseSchema);
    const sent = await buyer.api.request(path, messageResponseSchema, { method: 'POST', json: { text: 'Hola desde Android' } });
    const received = await seller.api.request(path + '?epoch=' + before.epoch, messagesResponseSchema);
    assert.equal(received.messages[0]?.id, sent.message.id);
    assert.equal(received.messages[0]?.text, 'Hola desde Android');
    console.log('Android HTTP: OTP, perfil, publicación, foto, edición, feed y conversación aprobados.');
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
    await h.close();
  }
}
void smoke().catch(error => { console.error(error); process.exitCode = 1; });
