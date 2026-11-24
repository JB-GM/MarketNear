# Verificación: web local
Fecha: 2026-10-20.
**Estado**: implementación y verificación automática completas; revisión visual de navegador pendiente.

## Evidencia ejecutada
- Spec Kit: resolver spec-template, setup-plan, setup-tasks y check-prerequisites. Feature activa006-web-app; sin hooks configurados ni rama/commit creados.
- Checklist documental8/8. Análisis previo de spec/plan/tasks:12 requisitos cubiertos por14 tareas, sin conflictos de constitución ni aclaraciones pendientes. Tres historiasP1.
- Investigación delegada conforme a skill plan; versiones comprobadas: React19.3.1, Vite8.3.4, plugin-react6.1.2, Node24.22 y TS6.0.3.
- Prueba inicial de cliente falló por módulos todavía inexistentes, antes de implementar.
- Instalación: Windows bloqueó enlace del nuevo workspace (EPERM); instaladas dependencias sin crear ese enlace, manteniendo workspaces/lockfile. Scripts npm del workspace funcionan. npm install --package-lock-only completó con auditoría de0 vulnerabilidades. No se cambiaron permisos del SO ni secretos.
- Compilación web y tipos aprobados:131 módulos; JS360.35kB (gzip108.33), CSS29.43kB (gzip7.22). Sin llamadas a fuentes/scripts externos ni catálogo ficticio en base real.
- npm test final:56 pruebasAPI aprobadas (33347.4237ms),10 web aprobadas (6303.1613ms), cero fallos; incluye compilación shared/API/web y tipos de código/tests.
- npm run test:smoke: recorrido HTTP fases1–5 aprobado6414ms, dos cuentas y observador PowerShell real.
- npm run test:web:smoke: HTML/módulos/CSS servidos por Vite y proxyHTTP OTP/perfil/feed reales aprobados449ms. Bases y archivos efímeros, sin correo real ni tokens mostrados.

## Qué cubren las10 pruebas web
- Sesión por pestaña, recarga de storage, eliminación solo clave MarketNear y fallback memoria.
-401 tardío no elimina token nuevo;403 conserva sesión;429 muestra espera.
- Validación de respuesta y FormData sin Content-Type manual; escritura se intenta una sola vez.
- Diez cambios de chat en páginas, cursor exacto, tombstone y resetepoch; sin peticiones superpuestas ni actualización trasstop.
- Rutas inválidas/prototipo/segmentos sobrantes rechazados.
- Componentes React: correo/código->perfil obligatorio->feed vacío honesto->salida sin datos privados.
- Guardado parcial: publicación persistida y fallo de foto ofrece editar mismoID sin duplicar creación.
- Red caída al arrancar conserva token y permite reintentar;401 posterior elimina sesión.
- Integración React/jsdom con APIHTTP/Mongo reales y dos cuentas: OTP/perfil, crear fotoPNG real recodificada por API, editar precio0/retirar foto, cerrar/reabrir, reportar, contactar, enviar HTML mostrado como texto, retirar mensaje, completar vendedor, reseñas bilaterales y consulta recibida.

## Trazabilidad
FR-001..003: Auth/Profile, schemas shared, App/SessionStore y tests de acceso/arranque/expiración. Sin GPS.
FR-004..006: Feed/Listing/ListingForm, filtros/paginación y contratos existentes; integración con fotos, edición y reporte. Casos de contrato/permisos siguen cubiertos por API.
FR-007..009: Chats/ChatSync/Reviews; pruebas cursor/epoch/borrado/cancelación y recorrido bilateral. Cursor nunca se adelanta al enviar.
FR-010: ApiClient, schemas y salida React escapada; errores seguros,429 y sin retry automático de escrituras.
FR-011: CSS adaptable320px+, navegación escritorio/móvil, etiquetas visibles, foco, skip-link, estados y dialog nativo. Implementado; apariencia, contraste y reflow real aún requieren revisión visual.
FR-012: compilación,66 pruebas y ambos smokes aprobados. Revisión de navegador no verificada.

## Bloqueo de revisión visual
Se inició servidorQA temporal y se intentó abrir http://127.0.0.1:5173 mediante CUA. El navegador integrado devolvió net::ERR_CONNECTION_TIMED_OUT; conexiones externas a ese proceso también fallaron. Se consultó la guía local y troubleshooting de Sites. No se cambió aplicación a hosting externo, no se abrió escucha pública ni se redujo seguridad.

Esto no es un pase de navegador. No hay captura ni confirmación visual desktop/móvil, foco real o contraste. T013 permanece abierta por esa parte; seguir quickstart en navegador local del usuario. El smoke en proceso sí prueba servidor Vite/proxy y el test DOM sí ejecuta componentes con API real; ninguno reemplaza evaluación visual.

## Límites
JWT sessionStorage legible porJS; no cookies HttpOnly ni garantía contra XSS. Cada pestaña mantiene su sesión; duplicar pestaña puede copiar storage según navegador. Cerrar sesión en duplicada antes de usar otra cuenta.

API requiere una instancia escritora por polling de fase4. Sin SMTP nuevo, nube, admin, Android, pagos o fotos de chat. Cierre de publicación y completar interacción son acciones separadas. Retiro requiere confirmación y no tiene restauración web. No se presenta fase6 como totalmente verificada mientras falta revisión visual.
