# Research: Reseñas y reportes
## Unicidad y reintentos
Decision: índice único interactionId/authorId y upsert $setOnInsert con includeResultMetadata; capturar E11000 y releer ganador. Comparar rating y comentario normalizado para 200 idéntico /409 distinto; primera creación 201.
Rationale: evita duplicados reales bajo concurrencia; un find previo no basta.
Alternatives: solo comprobar existencia es vulnerable; sobrescribir reseña altera reputación sin contrato de edición.
## Elegibilidad
Decision: usar autorización existente y status completada; destinatario derivado de participantes, nunca del cuerpo.
Rationale: participantes inmutables, completar terminal e interacción persistente; lectura completada sigue siendo válida sin transacción.
Alternatives: transacción multi-documento exige replica set e infraestructura innecesaria.
## Lectura y privacidad
Decision: targetId/_id descendente, before/limit; agregado global count/average, null sin reseñas. Serializer explícito sin interactionId/listingId, email, zonas ni coordenadas.
Rationale: no divulgar contactos ni contexto privado. No duplicar contadores en User.
Alternatives: promedio solo página sería engañoso; snapshot global fuera de alcance.
## Reportes
Decision: índice único listingId/reporterId; primer motivo persiste, cualquier reintento válido confirma con mismo mensaje200. Nuevo201. Buscar existente antes de comprobar publicación permite reintento tras retiro.
Rationale: mínimo registro de señal privada; no modelo de edición. Se descarta recomendación opcional de conflicto409 en motivos distintos para mantener acuse uniforme sin cambios.
Alternatives: múltiples reportes por persona amplifican spam; moderación automática/panel fuera de alcance.
Visibilidad de publicación se lee al aceptar; retiro posterior puede coexistir y conserva reporte. Sin modificar Listing/version ni transacción.
## Límites
Decision: review10/min/usuario, report10/min/usuario, escrituras compartidas60/min/IP; lectura60/min/usuario y120/min/IP. ClockStore existente, cierre en runtime.close; reinicio borra ventanas.
Rationale: límites acotados sin nuevas dependencias. No se acepta X-Forwarded-For como identidad IP.
## Fuentes primarias
Investigación delegada por speckit-plan, completada antes de implementar.
- https://www.mongodb.com/docs/manual/core/index-unique/
- https://www.mongodb.com/docs/manual/core/write-operations-atomicity/
- https://mongoosejs.com/docs/tutorials/findoneandupdate
- https://www.mongodb.com/docs/manual/reference/operator/aggregation/sort/
Sin decisiones ni aclaraciones pendientes.
