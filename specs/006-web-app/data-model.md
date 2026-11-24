# Data model: proyecciones cliente
Sin nuevas colecciones ni cambios del servidor.
- SessionStore: token string|null, usuario validado de /me en React; storage key marketnear.session.v1. OTP nunca persistido. Salir elimina solo esa clave.
- Ruta: explorar,perfil,publicar,mis-publicaciones,chats; publicaciones/:id,editar/:id,chat/:id,resenas/:id. IDs24hex validados; desconocida muestra no encontrado, no rutas arbitrarias.
- Feed: filtros raw strings normalizados por listingQuerySchema, items y nextCursor; cambio filtros reinicia página y aborta petición anterior.
- Editor: campos type/category/title3..80/description10..1000/price>=0|null/zoneId; fotos existentes + nuevas<=3, cada nueva1..2MiB e image/jpeg|png|webp; servidor verifica bytes reales. Guardado y subida son pasos distintos; error posterior conservaID y ofrece continuar edición.
- Chat: Map mensajeID->PublicMessage, afterISO|null, epochUUID|undefined. Reset borra mapa, tombstone texto null. Envío no mueve after. Timer/controlador cancelados al salir.
- Reputación: proyección shared PublicReview, resumen count/averageRating|null, nextBefore. No zona ajena, email ni IDs de interacción públicos.
