# Implementation Plan: Publicaciones y feed
**Date**: 2026-10-20 | **Spec**: [spec.md](spec.md)
**Branch**: Sin rama creada; feature 003-listings-feed.
## Summary
CRUD propio, upload validado a disco y feed por rangos. Reutilizar auth/perfil/zonas.
## Technical Context
**Language/Version**: Node 24, TypeScript 6 strict, ESM.
**Primary Dependencies**: Stack existente; añadir multer 2.4, sharp 0.35, file-type 22 y tipos multer.
**Storage**: Mongo local; apps/api/var/{published,staging} fuera de Git.
**Testing**: node:test/supertest, imágenes sintéticas sharp y DB/directorio efímeros.
**Target Platform**: Windows, PowerShell y loopback.
**Project Type**: API monorepo.
**Performance Goals**: Recorrido menor a dos minutos; límites memoria/imagen explícitos.
**Constraints**: Tres fotos 2 MiB, dos cargas procesándose por proceso; sin nube ni frontend.
**Scale/Scope**: Catálogo pequeño de zonas; feed máximo 50 ítems por página.
## Constitution Check
Antes/después de diseño: conforme a cinco principios. Centroides/EXIF no salen;
schemas públicos únicos; permiso por recurso; errores seguros y pruebas. Sin excepciones.
## Project Structure
### Documentation (this feature)
spec, plan, research, data-model, contracts/listings, tasks, quickstart, verification
en specs/003-listings-feed; checklist separada.
### Source Code (repository root)
- packages/shared/src/listings.ts (constantes, entrada/salida/query/cursor schemas).
- apps/api/src/modules/listings/{listing.model,listing.distance,listing.cursor,
  listings.service,listings.controller,listings.routes,image-storage}.ts.
- config/database y app registran modelo/rutas/static; config/env añade UPLOAD_ROOT opcional.
- tests/listings.test.ts, listing-images.test.ts y listing-distance.test.ts.
- tests/helpers crea directorio aislado; smoke amplía recorrido con imagen sintética.
## Diseño
Listing guarda sellerId, type/category, title/description, price, images, zoneId,
status, createdAt inmutable, version CAS y deletedAt privado. Índices: status+createdAt+_id,
category y text title/description. Soft-delete conserva referencias futuras, sin feed/detalle.
Public serializer: id/sellerId/sellerName, contenido, zoneName/distanceBucket, estado/fecha;
sin coordenadas, zoneId, versión, deletedAt, email o zona privada del vendedor.
Todas las rutas de listing exigen JWT y perfil completo. Cambiar perfil no mueve publicación.
PATCH admite imágenes solo como subconjunto de URLs existentes; no URLs nuevas.
Escrituras propias con filtro sellerId+version+deletedAt:null, conflicto 409.
Feed carga centroides privados, calcula bucket por zona con Haversine (misma zona <1);
filtra zoneId IN antes de limit+1; q regex literal escapada, máximo 80 caracteres.
Orden createdAt DESC,_id DESC. Cursor base64url+HMAC firmado con JWT_SECRET y
schema compartido; scope hash incluye usuario/zona/filtros, no limit. Cambio de filtros
o de zona exige empezar de nuevo. Mine=true incluye cerradas; status solo con mine=true.
Upload: autorizar y leer snapshot antes de multer. Temporal único privado por petición,
diskStorage y límite3 archivos,2 MiB/archivo,sin campos. Firma file-type + sharp.decode
completa; JPG/PNG/WebP estáticos, 16M píxeles máximo, resize1600 y WebP sin metadata.
Nombre UUID del servidor; output <=2MiB. Publicar únicamente recodificaciones.
Cada original temporal se lee individualmente como buffer acotado: evita bloqueos
persistentes de libvips sobre archivos JPEG en Windows. No se usa memoryStorage.
Máximo dos ingestas activas; liberar slot y borrar temporales en finally.
Anexar imágenes mediante CAS del snapshot; limpiar nuevas si falla. Retirar anteriores
solo después de commit. Validar nombres antes de unlink; no usar originalname.
Static /uploads solo UUID.webp y published; no staging. CORP cross-origin para web local.
Cache-Control:no-cache en imágenes para revalidar tras retirarlas.
UPLOAD_ROOT .env opcional, por defecto apps/api/var estable entre src/dist. Tests aislados.
## Complexity Tracking
Sin violaciones. CAS necesario para límites concurrentes. No hay transacción Mongo+FS:
caída abrupta puede dejar huérfanos; limpieza normal de errores comprobada, sin prometer
recuperación tras crash. Regex de subcadena no explota índice text; suficiente para MVP local,
sin promesa de escalabilidad no medida.

