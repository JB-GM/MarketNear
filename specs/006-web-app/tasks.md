# Tasks: Web local
Input: spec/plan/research/data-model/contracts/web.md. Tests requeridos FR-012.
## Phase 1 Setup
- [x] T001 Crear apps/web/package.json, tsconfig.json, vite.config.ts e index.html; instalar React19/Vite8/tipos y jsdom/testing-library; root scripts/package-lock.json.
## Phase 2 Foundational
- [x] T002 Escribir tests sesión/401 tardío/contratos/polling en apps/web/tests/client.test.ts antes de código; FR-002/007/010.
- [x] T003 Implementar apps/web/src/lib/session.ts, api.ts, routes.ts y chat-sync.ts; storage por pestaña, abort,401 por token, cursor/epoch/reset/tombstones.
- [x] T004 Crear apps/web/src/context.tsx, components.tsx, App.tsx y main.tsx: sesión verificada, guards, estados accesibles, dialog, navegación hash; FR-002/003/011.
## Phase 3 US1 Acceso/perfil P1
Independent Test: email->OTP->perfil->feed, recarga/salida,401/red caída.
- [x] T005 [US1] Escribir flujos UI en apps/web/tests/ui.test.tsx antes de pantallas; FR-001/003/010/012.
- [x] T006 [US1] Implementar apps/web/src/pages/Auth.tsx y Profile.tsx con schemas shared, cooldown60s y zonas fijas; nombre2..80 y sin controles.
## Phase 4 US2 Publicaciones P1
Independent Test: crear/foto/filtros/detalle/editar/cerrar/retirar con sesiones reales.
- [x] T007 [US2] Implementar apps/web/src/pages/Feed.tsx: filtros shared/páginas, cards, vacío/error/carga y propias; FR-004.
- [x] T008 [US2] Implementar apps/web/src/pages/ListingForm.tsx: title3..80,description10..1000,precio>=0|null,zona,3fotos2MiB; recuperación de guardado parcial; FR-005.
- [x] T009 [US2] Implementar apps/web/src/pages/Listing.tsx: detalle/acciones dueño, contacto/reportar/reseñas y confirmaciones; FR-006/010.
## Phase 5 US3 Conversar/valorar P1
Independent Test: dos sesiones, polling/borrados/completar/reseñar/reportar, retiro persiste.
- [x] T010 [US3] Implementar apps/web/src/pages/Chats.tsx: listado paginado, polling, enviar1..500/eliminar propio/completar vendedor y reseñar1..5/comment300; FR-007/008/009.
- [x] T011 [US3] Implementar apps/web/src/pages/Reviews.tsx con resumen global/páginas; FR-009.
## Phase 6 Polish
- [x] T012 Crear apps/web/src/styles.css y SVG propio: escritorio/móvil320px+, teclado/foco/labels/contraste y estados; FR-011.
- [ ] T013 Crear apps/web/tests/qa-server.ts con API/Mongo/almacenamiento efímeros y Vite para QA; probar navegador real con CUA y límites de entorno explícitos; FR-012.
- [x] T014 Ejecutar build/tests/web/regresión API/smoke; actualizar README.md y specs/006-web-app/{quickstart,verification,spec,tasks}.md. No Android.
## Dependencies & Execution Order
Setup->Foundational->US1->US2->US3->Polish. Tests preceden implementación. No agentes de código.
## Parallel Examples
Tras contratos, Profile y Feed son archivos independientes; integración y cliente se realizan secuencialmente. Investigación delegada por skill plan.
## Implementation Strategy
Cerrar sesión/contratos/cancelación primero, luego formularios y flujos; CSS común para coherencia. Validar software real sin datos inventados en base de usuario.

## Pendiente de entorno
T013: helper QA creado y apertura CUA intentada; navegador devolvió timeout en loopback. Falta revisión visual real desktop/móvil. No se marca completada por pruebas DOM/HTTP. Smoke adicional: apps/web/tests/web-smoke.ts, npm run test:web:smoke aprobado.
