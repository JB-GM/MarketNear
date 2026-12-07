# Verificación del feed Android

Fecha: 2026-12-07. APK 0.3.2, versionCode 8, paquete `com.marketnear.android`, API `https://marketnear.onrender.com`.

## Resultado

La bienvenida, la búsqueda y las acciones ahora son la cabecera de la misma FlatList que contiene las publicaciones. Se redujeron los espacios y tamaños de la cabecera, conservando el estilo existente y controles táctiles de al menos 44 dp. Explorar y Mis anuncios comparten la corrección. Carga, errores y resultados vacíos conservan los controles de búsqueda.

## Comprobaciones

- `npm run test:android`: tipos correctos y siete pruebas aprobadas.
- `git diff --check`: sin errores.
- Compilación release con JDK 17, Expo prebuild y Gradle en la copia corta `C:\mn`: correcta, ARM64 y ARMv7.
- `apksigner verify --print-certs`: firma válida y certificado existente SHA256 `8f29965bfa5ae69ce8a4f1ddf7f0f6c1a97ad37e6fe4c0e4ece3825e80a8a17c`.
- `aapt dump badging`: versión 0.3.2 / 8 y paquete esperado.
- Actualización con reinstalación sobre el POCO 2312FPCA6G conectado, Android 16: correcta, conservó sesión y datos.
- Verificación visual física con tres anuncios temporales y fotos: antes el título seguía fijo al deslizar; después el título y buscador desaparecen, una tarjeta completa queda visible y se puede continuar hasta la siguiente. Evidencia local ignorada: `work/feed-scroll/before.png`, `after-top.png`, `after-scroll.png`.
- Volver arriba, abrir filtros, aplicar Hogar, buscar `desplazamiento`, borrar búsqueda, restablecer filtros y abrir el detalle de un anuncio: correcto.
- Mis anuncios muestra su cabecera compacta y estado vacío correctamente.
- Se eliminaron los tres anuncios temporales mediante sus IDs exactos; las tres respuestas fueron satisfactorias. Evidencia local: `work/feed-scroll/cleanup.json`.

La revisión física cubre un teléfono; no establece validación en otros modelos ni instalación en los otros dos dispositivos previstos. La paginación y el refresco mantienen sus manejadores existentes; no se generó un catálogo grande para probar varias páginas físicamente.

## Entrega

Archivo local ignorado: `outputs/MarketNear-Android-0.3.2.apk`.

SHA256: `875b6275e58463544bedae932914bd56c04826a21bae3a96222caf7731e395a0`.

El script de compilación obtiene el nombre del APK de la versión configurada para evitar entregar versiones futuras con un nombre anterior.
