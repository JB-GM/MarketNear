# Tasks: Interacciones y chat
**Input**: spec/plan/research/data-model y contracts/chat.md.
**Tests**: FR-012. Todas las tareas pertenecen a fase4 del producto.
## Phase 1: Setup
- [x] T001 Crear schemas estrictos de interacción/mensaje/query/IDs en packages/shared/src/chat.ts; texto trim1..500, páginas100/50 y epoch UUID; exportar index.ts.
- [x] T002 Escribir pruebas de contacto, permisos y persistencia antes de código en apps/api/tests/interactions.test.ts y chat-fixtures.ts.
## Phase 2: Foundational
- [x] T003 Crear interaction.model.ts y message.model.ts con índices únicos/de lectura; registrar modelos en config/database.ts.
- [x] T004 Extraer ClockStore existente a middleware/rate-limit-store.ts; auth-rate-limit.ts lo reutiliza, sin cambiar reglas auth.
## Phase 3: US1 Contactar (P1)
**Independent Test**: Diez contactos devuelven un ID; listado de ambos sin terceros.
- [x] T005 [US1] Implementar upsert único, aceptación activa, recuperación/idempotencia y listado paginado propio en modules/interactions/interactions.service.ts (FR-001..003).
- [x] T006 [US1] Crear controladores/rutas validados; montar POST listings/:id/interactions antes del router de publicaciones en app.ts (FR-002/010).
## Phase 4: US2 Mensajes (P1)
**Independent Test**: Enviar/pollear/retirar con dos participantes y rechazar tercero.
- [x] T007 [US2] Escribir escenarios de texto, tombstones, empates, escritura lenta, epoch y límites en apps/api/tests/messages.test.ts.
- [x] T008 [US2] Implementar cola que libera claves en modules/messages/conversation-queue.ts y timestamps monotónicos confirmados en messages.service.ts (FR-005/011).
- [x] T009 [US2] Implementar lectura/envío/retiro con autorización, texto nullable en tombstone y serializer explícito en messages.service.ts (FR-004/006/008/010).
- [x] T010 [US2] Crear messages.controller.ts/messages.routes.ts/message-rate-limit.ts; límites usuario/IP de contrato y cleanup al cerrar app (FR-009).
- [x] T011 [US2] Crear observador scripts/watch-chat.ps1: cada4s, nextAfter/epoch, drenar hasMore y mostrar borrados sin tokens.
## Phase 5: US3 Completar (P1)
**Independent Test**: Solo vendedor, repetir conserva fecha, interacción persiste sin mensajes.
- [x] T012 [US3] Añadir transición idempotente seller-only en interactions.service/controller/routes y pruebas en interactions.test.ts (FR-007/008).
## Phase 6: Polish
- [x] T013 Ampliar apps/api/tests/smoke.mjs para dos usuarios, iniciar/enviar/pollear/borrar/completar y persistencia tras retirar listing.
- [x] T014 Ejecutar build/tests/smoke y validar sintaxis del observador; evidencia en specs/004-interactions-chat/verification.md.
- [x] T015 Actualizar quickstart.md, README.md y estados spec/tasks; no avanzar a reseñas.
## Dependencies & Execution Order
T001..004 → US1 → US2 → US3 → T013..015. Pruebas preceden comportamiento nuevo.
## Parallel Examples
Investigación delegada por skill de plan; implementación secuencial. Tests de mensajes
y contactos están en archivos distintos, sin necesidad de agentes de implementación.
## Implementation Strategy
Cerrar unicidad y participantes antes de chat; comprobar orden real de commits con
reloj congelado y tombstones antes de declarar polling fiable. Sin dependencias nuevas.
