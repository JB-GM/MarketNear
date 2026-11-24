# Plan técnico 007

Conservar MongoDB y la capa de modelos. El móvil será otro cliente de la API y reutilizará los contratos de `packages/shared`; no recibe credenciales de MongoDB.

- **FR-001**: conexión con modos preparar, verificar y solo conectar. Producción usa `autoIndex: false` y `autoCreate: false`. Para verificar, leer diferencias de índices mediante `Model.diffIndexes()` y rechazar los faltantes; tolerar índices adicionales. Preparación ejecuta `createCollection`, `createIndexes` y seed idempotente. Si hay conflictos, detenerse para resolverlos explícitamente.
- **FR-002**: validar la URI con el parser del driver incluido en Mongoose; usar SCRAM con usuario y contraseña. Ejemplo de conexión por loopback para VPS de una sola máquina; base remota por red privada y TLS.
- **FR-003**: índices parciales `sellerId/createdAt/_id` y `status/category/createdAt/_id` para publicaciones sin retirar, orden descendente por fecha e ID. El índice de texto y el simple de categoría dejan de declararse: la búsqueda literal no usa el primero y el nuevo compuesto cubre el filtro del feed. Los índices ya existentes no se eliminan automáticamente.
- **FR-004**: `/ready` consulta MongoDB mediante ping; `/health` sigue siendo una comprobación de proceso.
- **FR-005**: instrucciones operativas y estrategia de una sola instancia mientras chat y límites dependan de memoria local.

## Consistencia
No se alteran IDs, documentos existentes, representación de zonas, DTO ni reglas de privacidad. La constitución incorpora el objetivo VPS y móvil sin adelantar el despliegue ni la implementación móvil. No se agregan dependencias.

## Investigación
- [Mongoose: creación y comparación de índices](https://mongoosejs.com/docs/api/model.html#Model.diffIndexes())
- [MongoDB: índices parciales](https://www.mongodb.com/docs/manual/core/index-partial/)
- [MongoDB: seguridad autogestionada](https://www.mongodb.com/docs/manual/administration/security-checklist/)
