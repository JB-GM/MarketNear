# Tasks: Publicaciones, imágenes y feed
**Input**: spec/plan/research/data-model y contracts/listings.md.
**Tests**: FR-013; escribir antes del comportamiento nuevo.
## Phase 1: Setup
- [x] T001 Instalar multer/sharp/file-type/tipos; actualizar apps/api/package.json y package-lock.json.
- [x] T002 Crear constantes y schemas estrictos de entrada/salida/query/cursor en packages/shared/src/listings.ts y exportar en index.ts.
## Phase 2: Foundational
- [x] T003 Preparar almacenamiento efímero por test en apps/api/tests/helpers.ts y escribir casos CRUD/seguridad en tests/listings.test.ts.
- [x] T004 Crear modelo sellerId/type/category/title(3..80)/description(10..1000)/price>=0|null/images<=3/zoneId/status/createdAt/version/deletedAt en apps/api/src/modules/listings/listing.model.ts; registrar índices en config/database.ts.
## Phase 3: US1 Publicar y administrar (P1)
**Independent Test**: Crear/editar/cerrar/retirar propio, rechazar ajeno.
- [x] T005 [US1] Implementar perfil requerido, zona existente, creación/consulta y serializer privado en apps/api/src/modules/listings/listings.service.ts (FR-001/002).
- [x] T006 [US1] Implementar actualización CAS y retiro lógico, images como subconjunto, sin upsert en listings.service.ts (FR-003/008).
- [x] T007 [US1] Crear controladores/rutas validados en listings.controller.ts/listings.routes.ts y montar en app.ts; usar JWT existente (FR-004/012).
## Phase 4: US2 Fotografías (P1)
**Independent Test**: Upload real, lectura y limpieza con directorio aislado.
- [x] T008 [US2] Escribir pruebas de formato real/metadata/límites/concurrencia/autorización en apps/api/tests/listing-images.test.ts.
- [x] T009 [US2] Implementar multer a disco privado,3archivos*2MiB,2slots, firma+decode sharp16Mpx, WebP1600 sin metadata en modules/listings/image-storage.ts (FR-005/006).
- [x] T010 [US2] Integrar upload autorizado antes de parsear, CAS y limpieza compensatoria en listings.controller.ts/listings.service.ts (FR-007).
- [x] T011 [US2] Servir solo UUID.webp publicados en app.ts; config/env.ts UPLOAD_ROOT opcional, ignorar var en .gitignore y conservar temporales privados (FR-006/008).
## Phase 5: US3 Feed (P1)
**Independent Test**: Recorrer páginas y filtros, sin coordenadas.
- [x] T012 [US3] Escribir pruebas de límites exactos de Haversine y paginación/filtros en tests/listing-distance.test.ts y tests/listings.test.ts.
- [x] T013 [US3] Implementar Haversine/buckets y admisión de zonas antes de limit en modules/listings/listing.distance.ts y listings.service.ts (FR-009/010).
- [x] T014 [US3] Implementar cursor HMAC con createdAt/_id/scope validado en listing.cursor.ts; filtro Mongo por rangos y limit+1 en listings.service.ts (FR-011).
- [x] T015 [US3] Añadir mine/status, búsqueda regex escapada y serializer sin datos privados en listings.service.ts (FR-004/009/010).
## Phase 6: Polish
- [x] T016 Ampliar apps/api/tests/smoke.mjs con crear/subir/consultar/editar/retirar usando directorio y base efímeros.
- [x] T017 Ejecutar build/tests/smoke/audit, resolver errores y registrar evidencia en specs/003-listings-feed/verification.md.
- [x] T018 Actualizar quickstart.md, README.md y estados spec/tasks; no avanzar a chat.
## Dependencies & Execution Order
T001..004 → US1 → US2 → US3 → T016..018. Servicios de lectura ya pueden preparar
contexto de distancia antes de la prueba específica de US3.
## Parallel Examples
Tras schemas y modelo, casos de distancia y fotos usan archivos distintos; implementación
permanece secuencial para un desarrollador. No se requieren agentes de implementación.
## Implementation Strategy
Confirmar errores esperados antes de crear rutas; cerrar permisos y limpieza antes de feed.
No se declara completada fase con pruebas pendientes.

