import request from 'supertest';
import type { Harness } from './helpers.js';
export const listingBody = {
  type: 'articulo', category: 'hogar', title: 'Mesa de madera',
  description: 'Mesa en buenas condiciones para recoger en la zona.', price: 350,
};
export async function actor(h: Harness, email: string, zoneId?: string) {
  const zone = zoneId ?? (await h.models.Zone.create({
    name: 'Zona ' + email, municipality: 'Prueba', center: { type: 'Point', coordinates: [0, 0] },
  })).id;
  await h.auth.register({ email, password: 'Clave de pruebas 2026' });
  const session = await h.auth.verifyEmail({ email, code: h.codes.get(email)! });
  const header = 'Bearer ' + session.accessToken;
  await request(h.app).patch('/api/me').set('Authorization', header).send({ name: 'Persona de prueba', zoneId: zone }).expect(200);
  return { ...session, header, zoneId: zone };
}

