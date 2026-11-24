# Quickstart: fase 2
Estado: implementado y verificado; zonas iniciales ya preparadas en la base local.
Desde raíz, MongoDB activo y .env configurado:
```powershell
npm run seed:zones
npm run dev
```
Seed repetible; no borra cuentas ni cambia centroides ya corregidos.

En otra terminal, después del [login de fase 1](../001-auth-otp/quickstart.md)
(variable $session):
```powershell
$catalog = Invoke-RestMethod http://127.0.0.1:3000/api/zones
$headers = @{ Authorization = "Bearer $($session.accessToken)" }
$body = @{ name = 'Ana Pérez'; zoneId = $catalog.zones[0].id } | ConvertTo-Json
Invoke-RestMethod http://127.0.0.1:3000/api/me -Method Patch -Headers $headers -ContentType 'application/json' -Body $body
Invoke-RestMethod http://127.0.0.1:3000/api/me -Headers $headers
```
Esperado: catálogo de cuatro sin coordenadas; PATCH/GET 200, nombre y zona propios.
PATCH sin token 401, zona inexistente 400, cuerpo vacío 400.
Edición name-only permitida tras perfil completo; primer guardado parcial rechazado.

Comprobaciones:
```powershell
npm test
npm run test:smoke
```
Tests usan exclusivamente DB efímera. Smoke prepara catálogo de prueba, entra,
guarda perfil y vuelve a consultarlo. No enviar correos reales.
Centros aproximados deben verificarse antes de interpretar distancias futuras.

## Evidencia
2026-10-20: npm test aprobado, 22/22 casos y tipos estrictos; smoke HTTP real
aprobado en 1166 ms. Seed local ejecutado correctamente.
Comprobados catálogo sin coordenadas, cuatro zonas estables en repetición/concurrencia,
primer guardado completo, cambios parciales, persistencia tras OTP y autorización.
Ver [verification.md](verification.md) para trazabilidad y resultados.

