import request from 'supertest';
import { harness } from './helpers.js';
import { actor, listingBody } from './listing-fixtures.js';

export async function chatFixture(start = true) {
  const h = await harness();
  try {
    const seller = await actor(h, 'chat-seller@example.com');
    const buyer = await actor(h, 'chat-buyer@example.com', seller.zoneId);
    const outsider = await actor(h, 'chat-outsider@example.com', seller.zoneId);
    const listed = await request(h.app).post('/api/listings').set('Authorization', seller.header).send(listingBody).expect(201);
    const listingId = listed.body.listing.id as string;
    let interactionId = '';
    if (start) {
      const created = await request(h.app).post('/api/listings/' + listingId + '/interactions').set('Authorization', buyer.header).expect(201);
      interactionId = created.body.interaction.id as string;
    }
    return { h, seller, buyer, outsider, listingId, interactionId };
  } catch (error) {
    await h.close(); throw error;
  }
}
