# Data Model: interacciones y mensajes
## interactions
listingId,buyerId,sellerId ObjectId requeridos/inmutables.
status abierta|completada, defecto abierta. createdAt Date inmutable.
completedAt Date|null, null hasta transición de vendedor.
Índice único {listingId:1,buyerId:1}; índices {buyerId:1,_id:-1},{sellerId:1,_id:-1}.
Nunca borrar interacciones al retirar mensajes o listing.
## messages
interactionId/senderId ObjectId requeridos/inmutables.
text string trim1..500 en activo, null tras borrado.
deletedAt Date|null; createdAt Date inmutable; updatedAt Date requerido.
Índice {interactionId:1,updatedAt:1,_id:1}. No TTL ni cascadas.
Cada mutación de una conversación asigna updatedAt mayor que todo cambio persistido
y confirma antes de siguiente operación. DeletedAt corresponde al cambio de retirada.
Serializer de tombstone nunca devuelve texto original.
## Concurrencia
Cola efímera por interacción; máximo timestamp se consulta en DB dentro de la cola.
Reinicio conserva fechas persistidas y cambia epoch público no secreto.
No ejecutar instancias escritoras múltiples. Cambios manuales en DB no pertenecen al protocolo.

