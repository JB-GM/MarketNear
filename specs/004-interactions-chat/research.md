# Research: chat
Fecha: 2026-10-20.
## Interacción única
**Decision**: Índice único compuesto y upsert por los mismos campos; E11000 relee ganador.
**Rationale**: Evita duplicados concurrentes.
**Alternatives considered**: Comprobar existencia sin índice no garantiza unicidad.
Fuentes: https://www.mongodb.com/docs/manual/core/index-unique/
https://mongoosejs.com/docs/tutorials/findoneandupdate.html
## Polling fiable
**Decision**: Cola por conversación, timestamps de cambios estrictamente crecientes asignados
tras adquirir cola, confirmación antes de liberar, GET bajo misma cola y tombstones.
**Rationale**: Fecha+_id solos no resuelven actualización antigua con fecha igual; reservar
contador y escribir después permite commits invertidos. Esta solución se limita al
servidor local de un proceso, conforme al alcance.
**Alternatives considered**: Thread embebido cambia modelo y exige límites16MB; change
streams requieren replica set; ventanas de solapamiento por sí solas no garantizan no pérdida.
Fuentes: https://www.mongodb.com/docs/manual/core/write-operations-atomicity/
https://www.mongodb.com/docs/manual/reference/method/cursor.sort/
https://www.mongodb.com/docs/manual/changestreams/
## Borrado y estados
**Decision**: Texto null en tombstone, deletedAt/updatedAt conservados; interacción intacta.
Completar solo vendedor, sin detener chat ni cerrar publicación.
**Rationale**: Persistencia requerida y futura elegibilidad para reseñas.
**Alternatives considered**: Hard-delete pierde cambios para cliente y contexto de reseña.
## Límites
**Decision**: Reutilizar ClockStore en middleware común; límites independientes por usuario/IP.
**Rationale**: Reglas testeables sin duplicar implementación de auth.
Fuente: https://express-rate-limit.mintlify.app/reference/configuration
## Supuestos resueltos
Un solo proceso escritor; clientes pasan epoch/nextAfter, resetean estado al recibir reset.
No hay dependencias nuevas, perfiles privados adicionales ni notificaciones.

