import { publicZoneSchema, type PublicZone } from '@marketnear/shared';
import type { Models } from '../../config/database.js';

export async function listZones(models: Pick<Models, 'Zone'>): Promise<PublicZone[]> {
  const zones = await models.Zone.find()
    .select({ _id: 1, name: 1, municipality: 1 })
    .sort({ municipality: 1, name: 1, _id: 1 }).lean();
  return zones.map(zone => publicZoneSchema.parse({
    id: zone._id.toString(), name: zone.name, municipality: zone.municipality,
  }));
}

