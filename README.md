Despliegue activo: https://marketnear.onrender.com (Render + Atlas). Ver [guía de publicación](deploy/RENDER.md) y [preparación del lanzamiento](specs/017-production-launch/spec.md). Comprobar el servicio con `npm run check:live`. La interfaz 0.3.0 fue revisada por el usuario. Los planes de pago siguen como Próximamente.

# MarketNear
Marketplace social hiperlocal para Huauchinango y Xicotepec, Puebla.
Monorepo npm, TypeScript estricto y ESM; desarrollo con Spec Kit.

## Estado
Preparación para hosting y mejora móvil (2026-12-01): configuración de producción
HTTPS/CORS/proxy, registros sin datos sensibles, comprobación previa y herramientas
de publicación/respaldo en [deploy](deploy/README.md). Android 0.2.0 incorpora
catálogo con filtros, anuncios propios, tres fotos, cierre/retirada, reseñas y reportes.
El despliegue público exige VPS, dominio y verificación del servidor; el APK interno
de pruebas no sustituye una compilación de producción con HTTPS y firma propia.

Actualización 2026-11-25: registro con correo y contraseña, confirmación de correo,
acceso con contraseña y recuperación por código en web y Android. Las cuentas
anteriores conservan su ID y pueden crear contraseña desde «Olvidé mi contraseña».
La API anterior de acceso sin contraseña se retiró; actualizar los APK anteriores.
Consulta [fase 011](specs/011-password-auth/spec.md),
[contrato](specs/011-password-auth/contracts.md) y
[guía de verificación](specs/011-password-auth/quickstart.md).

Evidencia histórica de fases anteriores:
Fases 1 a 5 implementadas y verificadas localmente:
OTP, JWT, perfil, zonas, publicaciones, imágenes, feed, interacciones, chat de texto, reseñas y reportes.
66 pruebas aprobadas (56 API + 10 web), más smoke API y smoke Vite/proxy por HTTP real.
Chat por consultas cada 4 segundos, retiro de mensajes y cierre por vendedor. Web de fase 6 implementada y verificada automáticamente; revisión visual de navegador pendiente por bloqueo de conexión de esta sesión.

## Arranque en PowerShell
Desde la raíz del proyecto:
```powershell
npm ci
npm run setup:local
npm run seed:zones
npm run dev
```
En esta copia las dependencias, .env y zonas iniciales ya están preparados.
API: npm run dev. En otra terminal: npm run dev:web. Abrir http://127.0.0.1:5173. Si la API ya está ejecutándose con watch, reutilizarla. La web usa React 19 y Vite 8; nunca abrir dist/index.html directamente.
MongoDB debe estar activo en 127.0.0.1:27017; API http://127.0.0.1:3000.
setup:local genera secretos sin mostrarlos y no sobrescribe .env.
seed:zones inserta faltantes sin cambiar IDs ni centros ya corregidos.
Fase 3 incorpora multer, sharp, file-type y tipos multer; ya instalados en esta copia.
Al copiar o restaurar el proyecto, npm ci usa el lockfile actualizado.

## Endpoints disponibles
- POST /api/auth/register, POST /api/auth/verify-email, POST /api/auth/login.
- POST /api/auth/forgot-password y POST /api/auth/reset-password.
- GET /api/me y PATCH /api/me con JWT Bearer.
- GET /api/zones público, sin coordenadas.
- GET /health.
- GET/POST /api/listings; GET/PATCH/DELETE /api/listings/:id.
- POST /api/listings/:id/images y GET /uploads/UUID.webp.
- POST /api/listings/:id/interactions; GET /api/interactions.
- GET/POST /api/interactions/:id/messages; DELETE /api/messages/:id.
- PATCH /api/interactions/:id/complete (solo vendedor).
- POST /api/interactions/:id/reviews; GET /api/users/:id/reviews.
- POST /api/listings/:id/reports (acuse privado, sin GET).

Publicaciones requieren sesión y perfil completo. Feed con category/type/q/distance,
limit/cursor y mine=true para las propias. Solo dueño edita/cierra/retira.
Máximo tres fotos de2MiB cada una; recodificación WebP sin EXIF/GPS.
Archivos locales en apps/api/var (ignorado por Git), configurable con UPLOAD_ROOT.

Perfil: primer guardado requiere nombre y zona. Después admite uno o ambos campos.
Nombre trim, 2..80 caracteres y sin controles; zona debe existir.
No se edita email, identidad o verificación. Las reseñas recibidas muestran solo identidad pública y nombre, sin correo ni ubicación.

## Pruebas
```powershell
npm test
npm run test:smoke
```
Compilación shared/API/web, comprobación estricta de tipos y 66 pruebas.
Tests/smoke usan bases efímeras marketnear_test_<pid>_<aleatorio> y no borran marketnear.
MONGODB_TEST_URI opcional solo admite Mongo loopback con base inicial marketnear_test.
Smoke usa catálogo y almacenamiento aislados; entra, completa perfil, crea publicación,
sube foto, consulta feed, edita y retira publicación/imagen. También usa dos cuentas para conversar, ejecuta el observador PowerShell real, retira un mensaje y completa la interacción. Verifica reseñas bilaterales, reputación, reportes y persistencia tras retirar publicación.

## Documentos Spec Kit
- [.specify/memory/constitution.md](.specify/memory/constitution.md): reglas y alcance.
- [Fase 1: auth OTP](specs/001-auth-otp/spec.md).
- [Fase 2: zonas y perfil](specs/002-zones-profile/spec.md).
- [Plan de fase 2](specs/002-zones-profile/plan.md).
- [Tareas de fase 2](specs/002-zones-profile/tasks.md).
- [Guía de prueba de fase 2](specs/002-zones-profile/quickstart.md).
- [Evidencia y trazabilidad](specs/002-zones-profile/verification.md).
- [Fase 3: publicaciones, imágenes y feed](specs/003-listings-feed/spec.md).
- [Plan y tareas de fase 3](specs/003-listings-feed/plan.md).
- [Guía de prueba de fase 3](specs/003-listings-feed/quickstart.md).
- [Evidencia de fase 3](specs/003-listings-feed/verification.md).
- [Fase 4: interacciones y chat](specs/004-interactions-chat/spec.md).
- [Guía y observador de chat](specs/004-interactions-chat/quickstart.md).
- [Evidencia de fase 4](specs/004-interactions-chat/verification.md).
- [Fase 5: reseñas y reportes](specs/005-reviews-reports/spec.md).
- [Plan de fase 5](specs/005-reviews-reports/plan.md).
- [Tareas de fase 5](specs/005-reviews-reports/tasks.md).
- [Guía de prueba de fase 5](specs/005-reviews-reports/quickstart.md).
- [Evidencia de fase 5](specs/005-reviews-reports/verification.md).
- [Fase 6: web](specs/006-web-app/spec.md).
- [Plan y decisiones web](specs/006-web-app/plan.md).
- [Tareas web y revisión visual pendiente](specs/006-web-app/tasks.md).
- [Arranque y recorrido de la web](specs/006-web-app/quickstart.md).
- [Evidencia automática y límites visuales](specs/006-web-app/verification.md).
- [Preparación de MongoDB para VPS](specs/007-database-vps/quickstart.md).
- [Interfaz azul inspirada en Material 3](specs/008-ui-material/spec.md).
Las carpetas de cada fase incluyen investigación, modelo y contratos.
Skills oficiales: .agents/skills; scripts: .specify/scripts/powershell.
Revisar visualmente la web de fase 6 antes de decidir si continuar con Android opcional.

## Límites
Centros aproximados solo servidor; pendientes de verificación manual.
Los límites por IP/email están en memoria; intentos OTP persisten.
JWT sin revocación individual. Error posterior al consumo exige otro código.
Gmail real pendiente de credenciales: configurar SMTP_USER y SMTP_PASS juntos en .env;
sin ambos, solo development muestra código en consola. Nunca compartir .env.
Ninguna prueba automatizada envía correo real.
Las imágenes publicadas son accesibles por URL aleatoria. Fallos normales limpian sus
temporales/salidas; una caída abrupta puede dejar huérfanos sin barrido automático.
Feed ordenado por fecha/ID, sin snapshot ante ediciones concurrentes.


Chat requiere un solo proceso escritor de API por base. Conserva interacciones al retirar publicaciones; los mensajes retirados conservan marcador sin texto. El observador usa epoch para resincronizar tras reinicios. Límites de chat en memoria, reiniciados al reiniciar API.

Reseñas: solo participantes tras completar, una por autor/interacción, calificación1..5 y comentario opcional hasta300. Reintento idéntico200, distinto409; sin edición/eliminación. Consulta con sesión, promedio global y paginación before/limit. Reportes: uno por persona/publicación ajena, primer motivo persiste; sin moderación ni retirada automática. Ambos se conservan tras retirar publicación. Límites de reputación en memoria; detalle en contrato de fase5.

Web: sesión por pestaña, acceso OTP, perfil, feed/filtros, detalle, crear/editar/fotos, propias, chats, completar, reseñas y reportar. Sin datos de demostración en base real. sessionStorage es legible por JavaScript; no equivale a cookie HttpOnly. El navegador integrado no pudo conectar a loopback; revisión visual desktop/móvil sigue pendiente. El test web integrado ejecuta React/jsdom con API HTTP y Mongo reales, sin afirmar navegador visual.

- [Android: instalación interna y pruebas](specs/009-android-mvp/quickstart.md).
