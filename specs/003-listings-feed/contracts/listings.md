# Contrato REST: fase 3
Base /api. Todas las rutas de listings exigen Bearer y perfil completo.
401 sin sesión; 403 PROFILE_REQUIRED; 400 INVALID_INPUT; 403 FORBIDDEN ajeno;
404 LISTING_NOT_FOUND; 409 WRITE_CONFLICT/IMAGE_LIMIT; 415 INVALID_IMAGE.
## POST /listings
JSON {type,category,title,description,price?,zoneId?}; price defecto null, zona defecto propia.
No sellerId/images/status/createdAt del cliente. 201 {listing}.
## PATCH /listings/:id
JSON no vacío con campos de contenido, zoneId,status y/o images (subconjunto existente).
200 {listing}. No puede agregar URL de imagen; upload es la única vía.
## DELETE /listings/:id
204. Retiro lógico, quita fotos, oculta detalle/feed; conserva registro privado.
## GET /listings/:id
200 {listing} incluyendo cerrada si no retirada.
## GET /listings
query estricta: category,type,distance (<1km|1-3km|3-6km|>6km),q (trim1..80),
limit entero1..50 (defecto20),cursor,mine=true|false,status=activa|cerrada.
status solo con mine=true. Sin mine, solo activas. No offset.
200 {items:[listing],nextCursor:string|null}. Cursor depende de identidad/zona/filtros.
## POST /listings/:id/images
multipart/form-data, uno a tres archivos bajo images, sin campos extra.
2 MiB de entrada por archivo; máximo total3 en publicación. Solo dueño y activa.
201 {listing}. Recodifica a WebP sin EXIF/GPS. Campo equivocado/lote excesivo 400;
archivo demasiado grande 413, imagen inválida415, publicación llena/conflicto409.
## Listing público
{id,sellerId,sellerName,type,category,title,description,price,images,zoneName,
distanceBucket,status,createdAt}. Nunca coordenadas/zoneId/email/version/deletedAt.
## Archivos
GET /uploads/UUID.webp público, solo recodificaciones. Inexistente/temporal404.
Retirar fotos por PATCH images:[]; borrado físico posterior a actualización.
## Schemas compartidos
CATEGORIES,LISTING_TYPES,DISTANCE_BUCKETS; createListingSchema,updateListingSchema,
listingQuerySchema,listingIdParamsSchema,listingResponseSchema,listingFeedResponseSchema.
Cursor payload validado en shared, firmado y verificado exclusivamente en servidor.

