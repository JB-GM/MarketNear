# Implementation Plan: Zonas y perfil
**Branch**: Sin rama creada; feature 002-zones-profile.
**Date**: 2026-10-20 | **Spec**: [spec.md](spec.md)
**Input**: specs/002-zones-profile/spec.md

## Summary
Añadir zones privado con índice 2dsphere, seed idempotente y GET /api/zones público;
ampliar /api/me con PATCH autenticado sin cambiar contratos de auth.

## Technical Context
**Language/Version**: Node 24, TypeScript 6 estricto, ESM.
**Primary Dependencies**: Express 5, Mongoose 9, Zod 4 existentes; ninguna nueva.
**Storage**: MongoDB local. zones nuevo, users existente.
**Testing**: node:test, supertest, DB efímera y smoke del servidor compilado.
**Target Platform**: Windows y PowerShell, loopback.
**Project Type**: API monorepo npm.
**Performance Goals**: Recorrido de perfil menor a dos minutos; no prometer cargas sin medir.
**Constraints**: Sin GPS, sin coordenadas públicas, sin frontend y sin recrear auth.
**Scale/Scope**: Cuatro zonas, consulta pública y edición de perfil propio.

## Constitution Check
Antes de investigación: cinco principios cumplidos. Sin excepciones.
Después del diseño: contrato Zod compartido; centroides solo servidor; serializer de lista;
JWT existente; capas modulares; pruebas de seguridad y regresión. Sin cambios de constitución.

## Project Structure
### Documentation (this feature)
spec.md, plan.md, research.md, data-model.md, contracts/profile.md, tasks.md,
quickstart.md y checklists/requirements.md bajo specs/002-zones-profile.

### Source Code (repository root)
- packages/shared/src/profile.ts y zones.ts; reexportar desde index.ts.
- apps/api/src/modules/zones/zone.model.ts, zones.seed.ts, zones.service.ts,
  zones.controller.ts y zones.routes.ts.
- apps/api/src/scripts/seed-zones.ts; comando root npm run seed:zones.
- apps/api/src/config/database.ts registra Zone y espera su índice.
- apps/api/src/modules/users/{user.model,profile.service,me.controller,me.routes}.ts.
- apps/api/src/app.ts monta catálogo y servicios.
- apps/api/tests/zones-profile.test.ts, zones-seed.test.ts y tests/smoke.mjs amplían aceptación.
**Structure Decision**: Reutilizar módulos/auth/serializer/errores; ninguna capa genérica nueva.

## Diseño
GeoJSON Point: [longitud, latitud], exactamente dos finitos y rangos WGS84.
center select:false, índice 2dsphere; clave única compuesta municipality+name.
Seed de cuatro centros aproximados en backend; upsert con $setOnInsert conserva
correcciones manuales e IDs, catch E11000 solo si la clave ya existe. No borrar zonas.
Seed explícito vía comando; no ejecutarlo automáticamente en cada arranque.
La API vacía responde zones:[] hasta preparar el catálogo. Orden estable municipality/name/_id.
Projection fija y serializer explícito devuelven solo id/name/municipality.
Consulta GET zones no acepta parámetros; shared define query estricta vacía.

profileSchema requiere name (trim, 2..80, sin controles) y zoneId ObjectId.
updateProfileSchema permite uno o ambos campos, exige al menos uno y rechaza extras/null.
Primer guardado valida perfil resultante completo. Resolver zona mediante exists.
Leer usuario autenticado actual y hacer $set exclusivamente de claves enviadas:
no sobrescribir el campo que el cliente omitió; no upsert; usar returnDocument:'after',
runValidators:true y serializer ya existente. Concurrentes mismo campo: última escritura gana.
Dos campos diferentes conservan ambos. Zona sin rutas de borrado: no necesita transacción.
Solo identity de res.locals.user, nunca un ID suministrado por cliente.

## Complexity Tracking
Sin violaciones. Evitar perfilComplete nuevo para conservar la forma del contrato auth.
La completitud se deduce de name/zoneId. La interfaz y bloqueo de acciones futuras se
implementarán al crear esos recursos, no como middleware global que bloquee onboarding.

