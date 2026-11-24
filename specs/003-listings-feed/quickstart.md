# Quickstart: fase 3
Estado: implementado y verificado localmente.
Dependencias nuevas: multer, sharp, file-type y @types/multer.
Desde raíz, Mongo activo y .env de fases previas:
```powershell
npm ci
npm run seed:zones
npm run dev
```
Después de login y perfil completo ($session de guías previas):
```powershell
$headers = @{ Authorization = "Bearer $($session.accessToken)" }
$body = @{ type='articulo'; category='hogar'; title='Mesa de madera'; description='Mesa en buenas condiciones para recoger en la zona.'; price=350 } | ConvertTo-Json
$created = Invoke-RestMethod http://127.0.0.1:3000/api/listings -Method Post -Headers $headers -ContentType 'application/json' -Body $body
Invoke-RestMethod 'http://127.0.0.1:3000/api/listings?limit=10' -Headers $headers
Invoke-RestMethod 'http://127.0.0.1:3000/api/listings?mine=true' -Headers $headers
$id = $created.listing.id
curl.exe -X POST "http://127.0.0.1:3000/api/listings/$id/images" -H "Authorization: Bearer $($session.accessToken)" -F "images=@C:/ruta/foto.jpg"
```
Cambiar C:/ruta/foto.jpg por archivo propio JPG/PNG/WebP <=2MiB. No definir Content-Type
manualmente con curl: debe incluir boundary. Escapar rangos en URL con percent-encoding.
Pruebas:
```powershell
npm test
npm run test:smoke
```
Tests y smoke no modifican DB real ni var del usuario.

## Edición y retirada
Después de crear ($headers y $id de arriba):
```powershell
$patch = @{ title='Mesa actualizada'; price=0 } | ConvertTo-Json
Invoke-RestMethod "http://127.0.0.1:3000/api/listings/$id" -Method Patch -Headers $headers -ContentType 'application/json' -Body $patch
Invoke-RestMethod "http://127.0.0.1:3000/api/listings/$id" -Headers $headers
# Retirar esta publicación de prueba:
Invoke-RestMethod "http://127.0.0.1:3000/api/listings/$id" -Method Delete -Headers $headers
```
Para cerrar sin retirar: PATCH {"status":"cerrada"}. Se conserva en mine=true.
Para retirar fotos: PATCH {"images":[]} o un subconjunto de las URLs actuales.
No se admiten URLs nuevas por JSON. Un cursor devuelto en nextCursor debe reenviarse
con los mismos filtros; null significa fin. No reutilizarlo después de cambiar zona de perfil.

## Archivos y privacidad
Originales en staging privado; solo WebP sin metadata se sirve en /uploads/UUID.webp.
Almacenamiento por defecto apps/api/var, fuera de Git; UPLOAD_ROOT opcional en .env.
JPG/PNG/WebP reales hasta2MiB; máximo3 en cada publicación, entrada<=16Mpx.
El contenido real decide el tipo, no la extensión ni el MIME declarados.
Centroides siguen aproximados; respuesta solo zoneName y distanceBucket.

## Evidencia del 2026-10-20
npm test: 34/34 pruebas y compilación/tipos aprobados.
npm run test:smoke: recorrido HTTP completo aprobado en1554ms.
npm audit --omit=dev: cero vulnerabilidades reportadas.
Ver [verification.md](verification.md) para límites, seguridad y trazabilidad.

