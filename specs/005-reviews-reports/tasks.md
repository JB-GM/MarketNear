# Tasks: Reseñas y reportes
**Input**: spec.md, plan.md, research.md, data-model.md y contracts/reputation.md.
**Tests**: exigidas por FR-010; antes de implementación.
## Phase 1: Setup
- [x] T001 Crear schemas estrictos en packages/shared/src/reputation.ts y exportar index.ts: rating entero1..5, comentario opcional trim máximo300 vacío->null, sin controles salvo TAB/LF/CR; enum de cuatro motivos, IDs y paginación1..50.
## Phase 2: Foundational
- [x] T002 Crear validadores ID/query en apps/api/src/middleware/reputation-validation.ts y límites/cierre de stores en reputation-rate-limit.ts; FR-009.
## Phase 3: US1 Reseñar (P1)
**Independent Test**: Diez reseñas simultáneas crean una; ambos participantes pueden reseñar tras completar.
- [x] T003 [US1] Escribir permisos/concurrencia/reintentos/inputs en apps/api/tests/reputation.test.ts antes de implementar; FR-001..003/005/008/010.
- [x] T004 [US1] Crear apps/api/src/modules/reviews/review.model.ts: IDs requeridos inmutables, rating entero1..5, comment máximo300 o null, createdAt inmutable; índice único interactionId/authorId e índice targetId/_id; registrar config/database.ts.
- [x] T005 [US1] Implementar reviews.service.ts, reviews.controller.ts y reviews.routes.ts bajo apps/api/src/modules/reviews/: autorización terminal, destinatario derivado, upsert/E11000,201/200/409 y serializer privado; integrar app.ts.
## Phase 4: US2 Reputación (P1)
**Independent Test**: Páginas pequeñas sin duplicar y promedio global correcto, sin datos privados.
- [x] T006 [US2] Añadir paginación/promedio/vacío/privacidad y persistencia a apps/api/tests/reputation.test.ts; FR-004/005/008/010.
- [x] T007 [US2] Implementar consulta recibidas con summary global, nombres y before/limit en apps/api/src/modules/reviews/reviews.service.ts, controller y routes; sin interactionId/listingId/email/zona/coordenadas.
## Phase 5: US3 Reportar (P1)
**Independent Test**: Diez envíos crean un reporte privado; no cambia publicación.
- [x] T008 [US3] Añadir reportes/reintentos/retiro/cerradas/autorreporte/permisos a apps/api/tests/reputation.test.ts; FR-006..010.
- [x] T009 [US3] Crear apps/api/src/modules/reports/report.model.ts con IDs/fecha inmutables y enum spam|fraude|contenido_inapropiado|otro; índice único listingId/reporterId; registrar config/database.ts.
- [x] T010 [US3] Implementar reports.service.ts, reports.controller.ts y reports.routes.ts bajo apps/api/src/modules/reports/; primer motivo persiste, solo acuse, sin GET ni cambio de Listing; integrar app.ts.
## Phase 6: Polish
- [x] T011 Verificar límites/errores seguros en apps/api/tests/reputation.test.ts y extender apps/api/tests/smoke.mjs a reseñar/consultar/reportar con dos cuentas.
- [x] T012 Ejecutar npm test y npm run test:smoke; registrar evidencia en specs/005-reviews-reports/verification.md; actualizar README.md, quickstart.md, spec/tasks sin avanzar fase6.
## Dependencies & Execution Order
T001->T002->US1->US2->US3->T011/T012. Tests se escriben antes de código correspondiente.
## Parallel Examples
Tras contratos, modelo Report y modelo Review son archivos independientes; integración y tests compartidos se realizan secuencialmente. Investigación delegada por skill plan, sin agentes de implementación.
## Implementation Strategy
Primero elegibilidad y unicidad; después consulta privada y promedio; finalmente reportes. Cerrar con regresión de fases anteriores y HTTP real. Sin dependencias nuevas.
