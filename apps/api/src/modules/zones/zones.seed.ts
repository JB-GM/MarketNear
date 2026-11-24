import type { Models } from '../../config/database.js';

// Aproximaciones de desarrollo. Verificar antes de interpretar distancias.
// Nunca exportar este archivo desde packages/shared ni serializar center al cliente.
const initialZones = [
  { name: 'Huauchinango Centro', municipality: 'Huauchinango', center: { type: 'Point', coordinates: [-98.0525, 20.1736] } },
  { name: 'Necaxa', municipality: 'Juan Galindo', center: { type: 'Point', coordinates: [-98.009, 20.2119] } },
  { name: 'Tenango de las Flores', municipality: 'Huauchinango', center: { type: 'Point', coordinates: [-98.0032, 20.1666] } },
  { name: 'Xicotepec Centro', municipality: 'Xicotepec', center: { type: 'Point', coordinates: [-97.9614, 20.2767] } },
];

export async function seedZones(models: Pick<Models, 'Zone'>): Promise<void> {
  for (const zone of initialZones) {
    const filter = { name: zone.name, municipality: zone.municipality };
    try {
      await models.Zone.updateOne(filter, { $setOnInsert: zone }, {
        upsert: true, runValidators: true,
      });
    } catch (error) {
      // Otro seed ganó la inserción de la misma clave; no sobrescribir su centro.
      if (typeof error !== 'object' || error === null || !('code' in error) ||
          error.code !== 11000 || !(await models.Zone.exists(filter))) throw error;
    }
  }
}

