# Contrato REST: reputación
JWT Bearer obligatorio; no requiere perfil completo. JSON estricto. IDs ObjectId; cuerpos no admiten autor/destinatario/listing/interacción ni campos adicionales.
## POST /api/interactions/:id/reviews
Body {rating: entero1..5, comment?: string trim máximo300}. Vacío/ausente ->null almacenado; null explícito no admitido. Sin controles salvo TAB/LF/CR.
201 {review} al crear; 200 idéntico tras normalización; 409 REVIEW_EXISTS si distinto. 404 INTERACTION_NOT_FOUND para terceros/inexistente; 409 INTERACTION_NOT_COMPLETED si abierta.
review={id,targetId,author:{id,name},rating,comment,createdAt}. No interacción ni publicación.
## GET /api/users/:id/reviews
Query strict limit string1..50 default20; before?:ObjectId. Orden _id desc, nextBefore último ID si hay otra página.
200 {user:{id,name},summary:{count,averageRating},items:[review],nextBefore}. Promedio todas las recibidas, redondeado2decimales; null con count0. Usuario inexistente404 USER_NOT_FOUND. Sin filtros arbitrarios ni cuerpos de consulta.
## POST /api/listings/:id/reports
Body {reason:spam|fraude|contenido_inapropiado|otro}. 201 nuevo; 200 repetición válida de cualquier motivo (primer motivo persiste), incluso después de retiro. Respuesta siempre {message:"Reporte recibido."}; sin IDs/cantidad/motivo público.
Nuevo exige publicación no retirada (activa o cerrada), ajena. Propia400 SELF_REPORT; inexistente/retirada404 LISTING_NOT_FOUND.
No existe GET de reportes, ni cambio automático de publicación.
## Errores y límites
400 INVALID_INPUT; 401 sesión requerida; 429 RATE_LIMITED con Retry-After; 500 genérico sin internos. No otros campos en body/query, incluso POST query vacía obligatoria.
Review10/min/usuario; report10/min/usuario; ambas escrituras comparten60/min/IP. Lectura60/min/usuario y120/min/IP. Intentos inválidos autenticados también cuentan. Stores en memoria.
## Carreras y persistencia
Completar terminal y autor/destinatario inmutables; reseñas siguen válidas tras retirar publicación. Reporte nuevo acepta visibilidad al leer; retiro posterior no elimina registro. Lista y resumen no son snapshot entre sí ante inserciones concurrentes.
