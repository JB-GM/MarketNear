# Data model
## Review
interactionId, authorId, targetId: ObjectId requeridos inmutables. rating: entero 1..5 requerido inmutable. comment: string trim máximo 300 o null; vacío normaliza a null; sin controles salvo TAB/LF/CR. createdAt: Date requerida inmutable. Sin updatedAt ni TTL.
Índices: único interactionId+authorId; targetId asc + _id desc.
Estado: solo creación; sin edición ni eliminación. Mantener tras retirar publicación.
## Report
listingId, reporterId: ObjectId requeridos inmutables. reason: spam|fraude|contenido_inapropiado|otro requerido inmutable. createdAt: Date requerida inmutable.
Índice único listingId+reporterId. Sin lectura pública, TTL ni cascadas. Primer motivo gana.
## Proyecciones
Review: id,targetId,author:{id,name},rating,comment:null|string,createdAt. Sin interactionId/listingId.
Reseñas recibidas: user:{id,name},summary:{count,averageRating:null|number},items,nextBefore:null|ObjectId.
Resumen calculado en todas las recibidas. Nombres actuales o Usuario si falta perfil. No hay copia de ubicación/correo.
