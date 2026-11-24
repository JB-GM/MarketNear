# Research: fase 3
Fecha: 2026-10-20.
## Uploads
**Decision**: multer diskStorage en ruta autorizada, temporales privados y límites explícitos.
**Rationale**: No cargar originales completos en memoria ni confiar en nombre/MIME.
**Alternatives considered**: memoryStorage y extensión sola no cumplen objetivo.
Fuentes: https://expressjs.com/en/resources/middleware/multer/
https://github.com/mscdex/busboy#api
## Imágenes y privacidad
**Decision**: file-type para firma, sharp para decodificar y recodificar WebP sin metadata;
rechazar animados y limitar píxeles/dimensiones. Procesar secuencialmente en cada petición.
**Rationale**: metadata sola no prueba integridad; EXIF puede revelar GPS.
**Alternatives considered**: Guardar original expone metadata y archivos políglotas.
Fuentes: https://sharp.pixelplumbing.com/api-input/
https://sharp.pixelplumbing.com/api-output/
https://sharp.pixelplumbing.com/api-constructor/
## Feed
**Decision**: zonas admitidas calculadas antes de paginar, keyset createdAt/_id y cursor firmado
vinculado a filtros y perfil. Haversine se calcula únicamente dentro de API.
**Rationale**: Filtrar distancia después de limit omite resultados; desempate evita duplicados.
**Alternatives considered**: skip crece en coste y es inestable ante nuevas inserciones.
Fuentes: https://www.mongodb.com/docs/manual/reference/method/cursor.skip/
https://www.mongodb.com/docs/manual/reference/method/cursor.sort/
## Persistencia
**Decision**: CAS por version para editar/anexar/retirar y limpieza normal compensatoria de FS.
**Rationale**: Evita superar tres fotos y consumo de snapshots reemplazados.
**Alternatives considered**: Transacciones no cubren FS; cola externa fuera del MVP.
Fuente: https://www.mongodb.com/docs/manual/core/write-operations-atomicity/
## Pendientes
Centros siguen aproximados; no se recalibran en esta fase. Baseline 22 pruebas aprobado.
Verificar dependencias instaladas/audit y disponibilidad de sharp durante implementación.

