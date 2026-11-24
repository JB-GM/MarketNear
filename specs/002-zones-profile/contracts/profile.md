# Contrato REST: zonas y perfil
Base /api. JSON; errores seguros del contrato auth.

## GET /zones
Público. Sin query params admitidos.
200: { "zones": [ { "id": "<ObjectId>", "name": "Huauchinango Centro",
"municipality": "Huauchinango" } ] }
Lista con orden estable; vacía antes del seed. Nunca center, coordinates ni GeoJSON.
Query extra devuelve 400 INVALID_INPUT. No hay rutas CRUD de zonas.

## GET /me
Bearer JWT. Forma conservada de fase 1:
{ "user": { "id": "<ObjectId>", "email": "persona@example.com", "emailVerified": true,
"name": null, "zoneId": null, "createdAt": "<ISO>" } }
Tras guardar, name y zoneId contienen los datos propios. No se devuelve center ni
perfil ajeno. Cache-Control:no-store. 401 sin sesión válida.

## PATCH /me
Bearer JWT. JSON estricto, al menos un campo:
{ "name": "Ana Pérez", "zoneId": "<ObjectId existente>" }
Primer guardado requiere ambos. Después permite solo name o solo zoneId.
name trim, 2..80 caracteres y sin U+0000..001F/U+007F.
zoneId string de 24 hex. No null, no claves extra ni coordenadas.
200: misma forma que GET /me, perfil actualizado.
400 INVALID_INPUT: cuerpo inválido; PROFILE_INCOMPLETE: estado resultante incompleto;
INVALID_ZONE: ID válido de zona inexistente.
401 UNAUTHORIZED: token inválido o cuenta eliminada.
No upsert de cuentas. Todos los errores dejan campos sin cambios.
No se acepta id/userId/email en body para seleccionar a otro usuario.
Mismo campo en concurrencia: última escritura gana. Campos distintos: conservar ambos.

## Contratos compartidos
profileSchema, updateProfileSchema, publicZoneSchema, zonesResponseSchema y
zonesQuerySchema en packages/shared. Mantener auth/meResponseSchema sin campos nuevos.

