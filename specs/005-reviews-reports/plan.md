# Implementation Plan: Reseñas y reportes
**Branch**: Sin rama creada | **Date**: 2026-10-20 | **Spec**: [spec.md](spec.md)
## Summary
Reseñas inmutables entre participantes tras completar; lectura paginada y promedio calculado. Reportes privados únicos sin moderación. Sin dependencias nuevas.
## Technical Context
- Language/Version: TypeScript 6 estricto, ESM, Node 24.
- Primary Dependencies: Express 5, Mongoose 9, Zod 4 y express-rate-limit existentes.
- Storage: MongoDB 9 local; índices únicos creados por inicialización existente.
- Testing: node:test, supertest, Mongo temporal y smoke HTTP del servidor compilado.
- Target Platform: Windows/PowerShell, API local.
- Project Type: npm workspaces, API modular.
- Performance Goals: páginas limitadas a 50; índice targetId/_id; agregación global sin contadores desnormalizados. Sin benchmark de producción.
- Constraints: sin datos privados, sin transacciones/replica set ni administración; límites en memoria.
- Scale/Scope: dos modelos, dos módulos, tres endpoints; fase 5 solamente.
## Constitution Check
Antes de investigación y después del diseño: PASS en especificación previa, privacidad, Zod compartido, autorización por recurso, modularidad mínima y entrega verificada. No se altera auth/chat ni constitución. Sin excepciones.
## Project Structure
Documentos en specs/005-reviews-reports: spec, plan, research, data-model, contracts/reputation.md, quickstart, tasks, verification y checklists/requirements.
Código:
- packages/shared/src/reputation.ts: contratos estrictos y tipos.
- apps/api/src/modules/reviews/: review.model.ts, reviews.service.ts, reviews.controller.ts, reviews.routes.ts.
- apps/api/src/modules/reports/: report.model.ts, reports.service.ts, reports.controller.ts, reports.routes.ts.
- apps/api/src/middleware/reputation-validation.ts y reputation-rate-limit.ts.
- apps/api/src/config/database.ts y app.ts: registro/integración/cierre de stores.
- apps/api/tests/reputation.test.ts y smoke.mjs.
**Structure Decision**: módulos existentes de ruta/controlador/servicio/modelo. Reusar InteractionsService.participant, validateBody y ClockStore. Validadores de ID/query propios para no acoplar reputación a nombres de chat.
## Phase 0: Research
Agente de investigación requerido por skill plan; decisiones en research.md. Elegibilidad terminal evita transacción; unicidad real con índice compuesto y recuperación de E11000.
## Phase 1: Design
Modelo/contratos y guía completos; luego tasks y análisis de consistencia antes de código. Reseñas y reportes pueden implementarse separadamente tras contratos y registro.
## Complexity Tracking
Sin violaciones. No contadores en User, colas, migraciones destructivas ni nuevos paquetes.
