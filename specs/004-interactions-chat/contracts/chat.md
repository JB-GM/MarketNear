# REST: fase 4
Todas las rutas requieren JWT; errores seguros del contrato existente.
## POST /listings/:id/interactions
Sin cuerpo o {}. Primer contacto201 {interaction}, repetido200 mismo ID.
Perfil completo requerido solo al crear. Propia400 SELF_INTERACTION;
cerrada409 LISTING_CLOSED; retirada/inexistente404 LISTING_NOT_FOUND.
## GET /interactions
Query estricta limit1..50 (defecto20), before ObjectId opcional.
200 {items:[interaction],nextBefore:ObjectId|null}; solo buyer/seller propios, _id desc.
## PATCH /interactions/:id/complete
Sin cuerpo o {}. Solo seller. 200 {interaction}; idempotente, completedAt preservado.
Comprador403 FORBIDDEN, ajeno404 INTERACTION_NOT_FOUND.
## Interacción pública
{id,listingId,buyerId,sellerId,status,createdAt,completedAt,listingTitle,
listingAvailable,counterpart:{id,name}}. Sin email/zona/coords.
Listing retirada muestra título no disponible. Mismo contexto para ambos participantes.
## POST /interactions/:id/messages
JSON estricto {"text":"Hola, ¿sigue disponible?"}; trim1..500.
Rechazar controles ASCII salvo tabulación/salto de línea; no admitir secuencias ESC de terminal.
201 {message}; sender desde JWT. Sin imágenes ni campos extra.
## GET /interactions/:id/messages
Query after ISO UTC opcional, epoch UUID opcional, limit1..100 defecto100.
200 {messages:[message],nextAfter:ISO|null,hasMore:boolean,epoch:UUID,
reset:boolean,pollIntervalMs:4000}.
Cambios por updatedAt asc; nextAfter es del último cambio entregado, no hora local.
Drenar hasMore inmediatamente; luego esperar4s. Enviar epoch y nextAfter siguientes.
Epoch diferente provoca reset:true y página desde inicio; cliente limpia mapa local.
Merge por message.id, presentar por createdAt/id. Tombstone retira texto local anterior.
Consultar sin after permite reconciliación completa. Solo participantes.
## DELETE /messages/:id
Sin cuerpo o {}. Solo autor204, repetir204. Participante no autor403, ajeno404.
No borra interacción. Siguiente polling devuelve tombstone con text:null.
## Mensaje público
{id,interactionId,senderId,text:string|null,createdAt,updatedAt,deletedAt:ISO|null}.
## Límites
POST30/min/usuario y90/min/IP; DELETE60/min/usuario; GET120/min/usuario+300/min/IP.
Iniciar20/min/usuario. 429 RATE_LIMITED y Retry-After. Stores reiniciables.
Cuerpos/query/IDs inválidos400, sesión ausente401, recursos ajenos404 salvo rol conocido403.
Chat sigue disponible tras completed o listing retirada; completar no cierra publicación.

