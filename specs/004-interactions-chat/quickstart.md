# Quickstart: fase 4
Implementado y verificado localmente. Sin dependencias nuevas.
```powershell
npm run dev
```
Usar dos cuentas/perfiles distintos de guías anteriores: $sellerSession y $buyerSession.
Vendedor crea publicación activa y guarda $listingId.
```powershell
$sellerHeaders = @{Authorization="Bearer $($sellerSession.accessToken)"}
$buyerHeaders = @{Authorization="Bearer $($buyerSession.accessToken)"}
$started = Invoke-RestMethod "http://127.0.0.1:3000/api/listings/$listingId/interactions" -Method Post -Headers $buyerHeaders
$interactionId = $started.interaction.id
$body = @{text='Hola, ¿sigue disponible?'} | ConvertTo-Json
$sent = Invoke-RestMethod "http://127.0.0.1:3000/api/interactions/$interactionId/messages" -Method Post -Headers $buyerHeaders -ContentType 'application/json' -Body $body
Invoke-RestMethod "http://127.0.0.1:3000/api/interactions/$interactionId/messages" -Headers $sellerHeaders
& .\scripts\watch-chat.ps1 -InteractionId $interactionId -Token $sellerSession.accessToken
```
El observador consulta cada4s; Ctrl+C termina. En otra terminal puedes enviar mensajes.
Retirar/completar:
```powershell
Invoke-RestMethod "http://127.0.0.1:3000/api/messages/$($sent.message.id)" -Method Delete -Headers $buyerHeaders
Invoke-RestMethod "http://127.0.0.1:3000/api/interactions/$interactionId/complete" -Method Patch -Headers $sellerHeaders
Invoke-RestMethod http://127.0.0.1:3000/api/interactions -Headers $buyerHeaders
```
Texto retirado aparece como null con deletedAt; interacción persiste.
No ejecutar dos procesos escritores contra la misma base.
```powershell
npm test
npm run test:smoke
```
Pruebas exclusivamente en DB/directorios efímeros. 48 pruebas aprobadas y smoke con observador real. Ver [evidencia](verification.md).


Preparación: seguir [acceso OTP](../001-auth-otp/quickstart.md), [perfil](../002-zones-profile/quickstart.md) y [publicaciones](../003-listings-feed/quickstart.md). Guardar las respuestas de verificación OTP de cada cuenta en las variables sellerSession y buyerSession; listingId corresponde a la publicación del vendedor.

El observador conserva nextAfter y epoch, drena páginas y combina por ID. Tras reiniciar API vuelve a sincronizar todo. En un cliente propio conservar ambos valores y tratar el texto como texto, nunca HTML. Completar no cierra la publicación ni bloquea la conversación.
