# Quickstart: fase 5
Implementada localmente. Sin dependencias nuevas; evidencia de verificación en [verification.md](verification.md).
Preparar dos sesiones distintas con las guías de [OTP](../001-auth-otp/quickstart.md), [perfil](../002-zones-profile/quickstart.md), [publicaciones](../003-listings-feed/quickstart.md) y [chat](../004-interactions-chat/quickstart.md). Guardar respuestas de verificación como sellerSession y buyerSession; listingId e interactionId corresponden a su publicación/contacto. Ejecutar npm run dev en una terminal y las peticiones en otra.
```powershell
npm run dev
$buyerHeaders = @{Authorization="Bearer $($buyerSession.accessToken)"}
$sellerHeaders = @{Authorization="Bearer $($sellerSession.accessToken)"}
Invoke-RestMethod "http://127.0.0.1:3000/api/interactions/$interactionId/complete" -Method Patch -Headers $sellerHeaders
$reviewBody = @{rating=5; comment='Buena atención'} | ConvertTo-Json
Invoke-RestMethod "http://127.0.0.1:3000/api/interactions/$interactionId/reviews" -Method Post -Headers $buyerHeaders -ContentType 'application/json' -Body $reviewBody
Invoke-RestMethod "http://127.0.0.1:3000/api/users/$($sellerSession.user.id)/reviews?limit=20" -Headers $buyerHeaders
$reportBody = @{reason='spam'} | ConvertTo-Json
Invoke-RestMethod "http://127.0.0.1:3000/api/listings/$listingId/reports" -Method Post -Headers $buyerHeaders -ContentType 'application/json' -Body $reportBody
npm test
npm run test:smoke
```
Reporte debe hacerse antes de retirar publicación por primera vez. Repetir no duplica. Reseña idéntica devuelve200; cambio409. No hay interfaz ni lectura pública de reportes. Pruebas usan DB/almacenamiento efímeros.

El promedio incluye todas las reseñas recibidas, no solo la página; sin reseñas es null. Solo participantes reseñan, destinatario derivado por servidor. Comentario opcional hasta300 caracteres. Motivos: spam, fraude, contenido_inapropiado, otro. No renderizar comentarios como HTML.

Límites por minuto: reseñas10/usuario, reportes10/usuario, escrituras60/IP, consultas60/usuario y120/IP. Error429 incluye Retry-After. Al reiniciar API las ventanas se reinician.
