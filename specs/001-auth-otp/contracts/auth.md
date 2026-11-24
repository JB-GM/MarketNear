# Contrato REST: fase 1
Base http://127.0.0.1:3000. JSON UTF-8, máximo 100 KB.
Schemas y tipos públicos en @marketnear/shared.
Rechazar campos extra y objetos/arrays donde se espera string.
email: trim + lowercase, formato válido y máximo 254 caracteres.
code: string con exactamente seis dígitos ASCII, incluidos ceros iniciales.

## POST /api/auth/request-otp
Entrada: { "email": "persona@example.com" }
202: { "message": "Si el correo es válido, recibirás un código de acceso." }
La respuesta no distingue cuenta nueva/existente; no devuelve OTP ni existencia.
El formato inválido sí devuelve 400. No promete ocultar si el buzón recibe el mensaje.
El envío SMTP fallido da 503 genérico para cualquier email, sin consultar usuarios.
Rate limit: 429 y Retry-After, mismas reglas para nuevo/existente.
Cooldown 60s/email; máximo 5/h/email y 10/15min/IP.

## POST /api/auth/verify-otp
Entrada: { "email": "persona@example.com", "code": "012345" }
200:
{ "accessToken": "<JWT>", "tokenType": "Bearer", "expiresIn": 604800,
  "user": { "id": "<ObjectId>", "email": "persona@example.com",
            "emailVerified": true, "name": null, "zoneId": null,
            "createdAt": "<ISO-8601>" } }
name/zoneId null reservados para perfil futuro; nunca datos de otro usuario.
401 para código inexistente, incorrecto, agotado, vencido o usado:
{ "error": { "code": "INVALID_OTP", "message": "Código inválido o vencido." } }
Máximo cinco fallos persistidos por generación. Límite HTTP adicional:
30/15min/IP y 20/15min/email. Un intento correcto consumido no puede repetirse.

## GET /api/me
Header Authorization: Bearer <JWT>.
200: { "user": { "id": "<ObjectId>", "email": "persona@example.com",
"emailVerified": true, "name": null, "zoneId": null, "createdAt": "<ISO-8601>" } }
401 si falta token, es inválido, venció o su usuario no existe.
Solo lectura, sin PATCH ni edición de perfil en esta fase.

## GET /health
200: { "status": "ok" }. Solo disponible después de conexión e índices listos.
Sin datos sensibles. No se declara comprobación continua de Mongo en este endpoint.

## Errores comunes
Forma única { "error": { "code": "<estable>", "message": "<seguro>" } }.
400 INVALID_INPUT; 401 UNAUTHORIZED o INVALID_OTP; 404 NOT_FOUND;
413 PAYLOAD_TOO_LARGE; 429 RATE_LIMITED; 503 SERVICE_UNAVAILABLE;
500 INTERNAL_ERROR. Sin stack, paths, consulta, error SMTP ni secretos.
Respuestas auth/me: Cache-Control: no-store.
Schemas de respuestas también compartidos; serializer explícito impide fugas.
No hay refresh token ni logout remoto. El cliente cierra sesión retirando su token.

