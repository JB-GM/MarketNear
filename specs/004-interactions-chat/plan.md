# Implementation Plan: Interacciones y chat
**Date**: 2026-10-20 | **Spec**: [spec.md](spec.md)
**Branch**: Sin rama creada; feature 004-interactions-chat.
## Summary
Añadir interacción única, chat de texto por polling y completar solo por vendedor.
## Technical Context
**Language/Version**: Node24/TypeScript6 strict/ESM existentes.
**Primary Dependencies**: Express5, Mongoose9, Zod4 y express-rate-limit; ninguna nueva.
**Storage**: Mongo local standalone, colecciones interactions y messages.
**Testing**: node:test/supertest con reloj inyectable, base/directorio efímeros y smoke HTTP.
**Target Platform**: Windows/PowerShell, un proceso escritor.
**Project Type**: API monorepo.
**Performance Goals**: Poll recomendado4000ms; páginas mensajes<=100/interacciones<=50.
**Constraints**: Sin websockets, change streams, replica set ni transacciones multi-documento.
**Scale/Scope**: Texto1..500, soft-delete y estados abierta/completada.
## Constitution Check
Antes/después del diseño: conforme; contratos únicos, permisos por recurso, rate limit,
sin coordenadas privadas y pruebas. No cambiar principios.
## Project Structure
### Documentation (this feature)
spec, plan, research, data-model, contracts/chat, tasks, quickstart y verification.
### Source Code (repository root)
packages/shared/src/chat.ts; modules/interactions/{interaction.model,interactions.service,
interactions.controller,interactions.routes}.ts; modules/messages/{message.model,
conversation-queue,messages.service,messages.controller,messages.routes,message-rate-limit}.ts.
middleware/rate-limit-store.ts extrae ClockStore sin duplicar auth.
config/database y app integran módulos; tests/{interactions,messages}.test.ts;
tests/smoke.mjs; scripts/watch-chat.ps1.
## Diseño
Índice único listingId+buyerId; upsert con $setOnInsert y recuperación E11000.
Primer contacto requiere perfil completo, vendedor ajeno y publicación activa. Aceptación
atómica: actualizar version de listing solo si activa/no retirada antes de upsert de interacción.
Cierre/retiro concurrente queda ordenado respecto a ese punto de aceptación. No hay
transacción: caída posterior puede dejar version incrementada sin interacción; reintento seguro.
Repeticiones consultan interacción existente primero; no reabrir ni exigir publicación activa.
Listar own con OR buyer/seller y before ObjectId, orden _id desc, limit+1.
Serializer solo IDs/estado/fechas, listingTitle/listingAvailable y contraparte{id,name}.
No emails, zona privada ni coordenadas. Interacciones nunca tienen endpoint de delete.
Completar vendedor es idempotente, completedAt no se reescribe; no cierra listing ni chat.

Polling usa messages.updatedAt para cambios (no createdAt) y tombstones con text:null.
Una cola por interacción serializa escritura/borrado/lectura en un único proceso.
Dentro de cola: asignar updatedAt=max(reloj, último updatedAt persistido+1ms);
esperar commit antes de liberar cola. GET usa updatedAt>after, orden asc, limit+1,
nextAfter=último cambio entregado o after anterior, nunca hora del cliente/servidor vacía.
No reservar timestamp antes de tomar cola. Evita empates e inversión de commits.
Cada servicio tiene epoch UUID de sincronización; si cliente envía epoch anterior,
ignorar after y responder reset:true para reconciliación completa. Tras reinicio consulta
máximo persistido antes de la siguiente escritura. Clientes deben enviar epoch y avanzar
exclusivamente con nextAfter. Garantía limitada a un proceso escritor sobre la base.
La cola descarta claves al liberar última tarea, no mantiene locks inactivos.
Texto retirado se limpia a null y conserva mensaje/autor/fechas.
No se bloquea chat por estado completed ni por retiro de listing.
Límites: POST mensajes30/min/usuario+90/min/IP; DELETE60/min/usuario;
GET mensajes120/min/usuario+300/min/IP; iniciar20/min/usuario. Stores separados
en memoria con reloj de pruebas; se reinician con proceso.
Observador PowerShell: polling cada4s, drenar hasMore, conservar epoch y nextAfter.
## Complexity Tracking
Sin excepciones. Cola+reloj lógico necesarios para mantener mensajes separados en
Mongo standalone sin perder cambios temporales. No afirmar soporte distribuido.

