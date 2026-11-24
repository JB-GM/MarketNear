# Tasks: Zonas y perfil
**Input**: spec.md, plan.md, research.md, data-model.md y contracts/profile.md.
**Tests**: requeridos por FR-010. Escribir y ejecutar antes del comportamiento nuevo.
**Organization**: US1 catálogo; US2 perfil. Todas son tareas de fase 2 del producto.

## Phase 1: Setup
- [x] T001 Definir schemas Zod compartidos profileSchema (name trim 2..80 sin controles y zoneId ObjectId), PATCH no vacío y catálogo estricto en packages/shared/src/profile.ts y zones.ts; exportar en index.ts.

## Phase 2: Foundational
- [x] T002 Escribir escenarios de catálogo/seed e índice en apps/api/tests/zones-profile.test.ts y zones-seed.test.ts antes de implementar US1.
- [x] T003 Crear Zone con name/municipality trim 2..100 requeridos, center privado Point requerido, dos finitos longitude -180..180 y latitude -90..90, índice 2dsphere y clave única municipality+name en apps/api/src/modules/zones/zone.model.ts; registrar y esperar índice en config/database.ts y tests/helpers.ts.

## Phase 3: US1 Elegir zona (P1)
**Goal**: Cuatro opciones públicas sin coordenadas.
**Independent Test**: Consultar catálogo sin sesión y ejecutar seed tres veces.
- [x] T004 [US1] Crear seed de cuatro centros aproximados, idempotente, tolerante a concurrencia y conservando correcciones con $setOnInsert en apps/api/src/modules/zones/zones.seed.ts.
- [x] T005 [US1] Crear comando explícito seed en apps/api/src/scripts/seed-zones.ts y scripts root/apps/api de package.json; usar configuración sin imprimir secretos.
- [x] T006 [US1] Implementar proyección fija, serializer, servicio, controlador y GET /api/zones en apps/api/src/modules/zones/zones.service.ts, zones.controller.ts, zones.routes.ts y app.ts; query extra 400 (FR-001..003).

## Phase 4: US2 Completar perfil (P1)
**Goal**: Usuario edita solo nombre y zona propios.
**Independent Test**: Cuenta por OTP completa perfil y conserva datos tras reingreso.
- [x] T007 [US2] Escribir pruebas de PATCH autenticado, primer guardado completo, entrada inválida, zona inexistente, usuario ajeno y persistencia en apps/api/tests/zones-profile.test.ts.
- [x] T008 [US2] Implementar profile.service.ts en apps/api/src/modules/users: validar estado completo, zona existente, update solo claves enviadas y sin upsert; constraints de name en user.model.ts (FR-004..009).
- [x] T009 [US2] Ampliar me.controller.ts y me.routes.ts con PATCH y shared schema; identity solo desde auth, respuesta meResponseSchema y no-store (FR-004/007/010).
- [x] T010 [US2] Añadir pruebas de concurrencia entre campos, no mutación por error, centroides ocultos y cuenta eliminada en apps/api/tests/zones-profile.test.ts (FR-008/010).

## Phase 5: Polish
- [x] T011 Ampliar apps/api/tests/smoke.mjs para seed temporal, catálogo, completar perfil, PATCH parcial y consulta; sin modificar base real.
- [x] T012 Ejecutar build, tests completos y smoke; ejecutar seed real autorizado no destructivo y registrar evidencia en specs/002-zones-profile/quickstart.md y verification.md.
- [x] T013 Actualizar README.md y estado spec/tasks con comandos y limitaciones; no avanzar a publicaciones.

## Dependencies & Execution Order
T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011..T013.
US1 independiente de auth; US2 reutiliza auth y catálogo preparado.
No ejecutar tareas futuras antes de resolver fallos de las anteriores.

## Parallel Examples
Tras T001, los borradores de casos US1/US2 son independientes conceptualmente;
comparten archivo y se ejecutan secuencialmente para evitar conflictos.
No se requieren agentes de implementación paralelos.

## Implementation Strategy
Validar primero catálogo, luego perfil. Cerrar fase únicamente con suite auth+perfil
y smoke aprobado. No instalar dependencias nuevas ni recrear workspaces.

