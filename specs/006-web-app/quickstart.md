# Quickstart: web MarketNear
Implementada y verificada automáticamente. Revisión visual en navegador real pendiente por bloqueo de conexión del navegador integrado de esta sesión. Ver [evidencia](verification.md).

## Arranque local
MongoDB debe estar activo. Desde la raíz de MarketNear, terminal1:
```powershell
npm run dev
```
Terminal2:
```powershell
npm run dev:web
```
Abrir http://127.0.0.1:5173. Los puertos son estrictos: API3000 y web5173. Si ya hay procesos activos, reutilizarlos. No ejecutar dos API escritoras sobre la misma base.
Dependencias ya preparadas aquí; al restaurar/copiar:
```powershell
npm ci
npm run setup:local
npm run seed:zones
```
setup:local conserva .env existente. Nunca compartir secretos.

## Recorrido de dos cuentas
1. Entrar con correo y código. Sin Gmail SMTP en development, usar código de la consola de API. Reenvío espera60s y código dura10min.
2. Completar nombre y zona. El perfil no comparte GPS ni ubicación exacta con otros usuarios.
3. Publicar artículo/servicio, precio0 o vacío a convenir, zona y hasta3 fotos JPG/PNG/WebP de2MiB. Editar, retirar foto, cerrar/reabrir propia. Si foto falla tras guardar, usar Continuar editando fotos; no crear otra publicación.
4. Explorar y probar categoría, tipo, distancia, búsqueda, limpiar filtros y cargar más. Si base está vacía, aparece invitación a publicar; no se insertan anuncios ficticios.
5. Abrir otra pestaña sin copiar sesión (pestaña nueva escribiendo URL) o ventana privada; entrar con otro correo. La sesión es de pestaña, pero algunos navegadores copian sessionStorage al duplicarla: cerrar sesión en la duplicada antes de usar otra cuenta.
6. Abrir publicación ajena activa, contactar y enviar mensaje. En la otra cuenta, abrir Mis chats. Confirmar recepción y eliminación tras siguiente consulta4s. Solo autor elimina. Cambiar de chat y salir detienen consultas.
7. Vendedor completa con confirmación; ambos reseñan contraparte (1..5, comentario opcional300). Consultar reseñas y promedio global desde nombre/perfil. Completar no cierra publicación.
8. Reportar desde detalle ajeno, elegir motivo y confirmar. Es privado y no retira publicación automáticamente.
9. Perfil permite cambiar nombre/zona y salir (también móvil). Recargar conserva sesión de pestaña y vuelve a verificar /me. Error de red ofrece reintentar;401 vigente devuelve acceso.
10. Confirmar retiro de publicación propia solo con datos descartables: no hay restauración en UI; chats/reseñas persisten.

## Verificación reproducible
```powershell
npm test
npm run test:smoke
npm run test:web:smoke
```
npm test compila shared/API/web, verifica tipos y ejecuta56 testsAPI+10 web. El test integrado web usa React/jsdom con API HTTP y Mongo reales, dos cuentas y archivos temporales; no es un navegador visual.
Smoke API recorre fases1–5 con observador PowerShell real. Smoke web verifica HTML/módulos/CSS y proxy HTTP OTP/perfil/feed sobre base temporal.

## Revisión visual pendiente
Probar manualmente 1440px y390px (también320px): navegación, formularios, imágenes, menú inferior, foco de teclado, diálogos y ausencia de scroll horizontal. Revisar contraste y textos largos. No se afirma certificación de accesibilidad.
La herramienta CUA no pudo acceder a loopback (timeout), por eso esta comprobación sigue pendiente en tasks.md. No se publicará en nube para sortear el bloqueo.

## Build local
```powershell
npm run build
npm run preview --workspace=@marketnear/web
```
Preview usa5173 y necesita API activa3000. No abrir dist/index.html directamente: requiere servidor HTTP y proxy.
Sesión guardada solo en sessionStorage bajo clave MarketNear; fallback memoria si storage está bloqueado. JavaScript puede leerla, no equivale a cookie HttpOnly. Sin tokens/OTP en URL ni logs. No hay Android en esta fase.
