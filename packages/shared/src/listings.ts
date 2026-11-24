import { z } from 'zod';
import { objectIdSchema } from './auth.js';

export const CATEGORIES = ['hogar', 'tecnologia', 'ropa', 'vehiculos', 'alimentos', 'servicios', 'otros'] as const;
export const LISTING_TYPES = ['articulo', 'servicio'] as const;
export const DISTANCE_BUCKETS = ['<1km', '1-3km', '3-6km', '>6km'] as const;
export const MAX_LISTING_IMAGES = 3;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const imageUploadMetadataSchema = z.array(z.strictObject({
  fieldname: z.literal('images'), size: z.number().int().min(1).max(MAX_IMAGE_BYTES),
})).min(1).max(MAX_LISTING_IMAGES);
export const imagePathSchema = z.string().regex(/^\/uploads\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/);
export const listingStatusSchema = z.enum(['activa', 'cerrada']);
const fields = {
  type: z.enum(LISTING_TYPES), category: z.enum(CATEGORIES),
  title: z.string().trim().min(3).max(80).refine(v => !/[\u0000-\u001f\u007f]/.test(v)),
  description: z.string().trim().min(10).max(1000),
  price: z.number().finite().nonnegative().nullable(),
};
export const createListingSchema = z.strictObject({
  ...fields, price: fields.price.default(null), zoneId: objectIdSchema.optional(),
});
export const updateListingSchema = z.strictObject({
  ...fields, zoneId: objectIdSchema, status: listingStatusSchema,
  images: z.array(imagePathSchema).max(MAX_LISTING_IMAGES).refine(v => new Set(v).size === v.length),
}).partial().refine(v => Object.values(v).some(value => value !== undefined));
export const listingIdParamsSchema = z.strictObject({ id: objectIdSchema });
export const listingQuerySchema = z.strictObject({
  category: z.enum(CATEGORIES).optional(), type: z.enum(LISTING_TYPES).optional(),
  distance: z.enum(DISTANCE_BUCKETS).optional(),
  q: z.string().trim().min(1).max(80).refine(v => !/[\u0000-\u001f\u007f]/.test(v)).optional(),
  limit: z.string().regex(/^[0-9]{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(20),
  cursor: z.string().max(1024).regex(/^[A-Za-z0-9_-]+\.[a-f0-9]{64}$/).optional(),
  mine: z.enum(['true', 'false']).transform(v => v === 'true').default(false),
  status: listingStatusSchema.optional(),
}).refine(v => v.status === undefined || v.mine, 'status requiere mine=true.');
export const cursorPayloadSchema = z.strictObject({
  createdAt: z.iso.datetime(), id: objectIdSchema, scope: z.string().regex(/^[a-f0-9]{64}$/),
});
export const publicListingSchema = z.strictObject({
  id: objectIdSchema, sellerId: objectIdSchema, sellerName: z.string(),
  ...fields, images: z.array(imagePathSchema).max(MAX_LISTING_IMAGES), zoneName: z.string(),
  distanceBucket: z.enum(DISTANCE_BUCKETS), status: listingStatusSchema, createdAt: z.iso.datetime(),
});
export const listingResponseSchema = z.strictObject({ listing: publicListingSchema });
export const listingFeedResponseSchema = z.strictObject({
  items: z.array(publicListingSchema), nextCursor: z.string().nullable(),
});
export type CreateListing = z.infer<typeof createListingSchema>;
export type UpdateListing = z.infer<typeof updateListingSchema>;
export type ListingQuery = z.infer<typeof listingQuerySchema>;
export type PublicListing = z.infer<typeof publicListingSchema>;
export type DistanceBucket = typeof DISTANCE_BUCKETS[number];
