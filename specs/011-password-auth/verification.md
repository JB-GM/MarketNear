# Evidencia — 011

Fecha: 2026-11-25. Repositorio principal: `C:\Users\topix\OneDrive\Escritorio\ArchivosTec\GP\MarketNear`.

## Comprobado

- `npm test`: compilación shared/API/web y 68 pruebas API más 13 pruebas web, cero fallos.
- `npm run test:smoke`: servidor real compilado, MongoDB temporal, registro/verificación, dos cuentas, publicación con foto, edición, chat y observador PowerShell, reseñas, reportes y persistencia.
- `npm run test:web:smoke`: HTML, módulos, CSS y proxy web real, registro/verificación, acceso con contraseña, perfil y feed.
- `npm run test:android`: tipos estrictos y cuatro pruebas del cliente/configuración aprobadas.
- `npm run test:android:smoke`: cliente Android por HTTP, registro/verificación y acceso con contraseña, perfil, publicación/foto, edición, feed y conversación.
- Nueve casos nuevos de contraseña comprueban sal única, texto exacto, ausencia de secretos, cuenta inactiva hasta confirmar, rutas anteriores retiradas, recuperación, revocación de sesiones, cuenta antigua sin campos nuevos, protección de cuenta existente, separación de finalidades, caducidad, cinco intentos, concurrencia y límites de acceso. Se repitieron tras ampliar la prueba de cuenta antigua a documentos sin passwordHash/sessionVersion.
- Se conservaron las pruebas anteriores de HMAC, consumo único, reemplazo de generaciones, límites, JWT, CORS, errores SMTP y carreras de reenvío.
- El recorrido integrado de componentes web con API y MongoDB reales aprobó acceso con contraseña y operaciones de publicaciones/chat/reseñas/reportes. Las pruebas específicas de formularios cubren registro, contraseñas distintas, verificación previa a sesión y recuperación sin iniciar sesión automáticamente.
- APK ARM64 0.1.2 generado con bundle Hermes, versionCode 3, paquete `com.marketnear.android.test`, Android mínimo 24, target 36. Firma APK v2 verificada con apksigner y metadatos verificados con aapt.
- Archivo: `outputs/MarketNear-Android-pruebas-v0.1.2.apk` en la carpeta de entregables de esta sesión.
- SHA-256: `4F39AABF4656EBAFCFCF0E4C686BB2623DF7DD21C2A00BD582FA303A6BA0CED4`.
- Se aplicaron archivos selectivamente; copia previa en `work/auth-password-before` de la carpeta de esta sesión. No se modificó `.env` ni se borró la base de usuarios.

## Límites pendientes

- No hay remitente SMTP configurado. Las pruebas usan un EmailSender de captura o la consola de desarrollo; no demuestran recepción en un correo real. Configurar y verificar ambos mensajes según quickstart.md.
- El inventario del navegador devolvió `The browser access host is unavailable`. No se afirma una revisión visual de los formularios nuevos.
- No se instaló ni recorrió este APK en un teléfono durante esta entrega. Los recorridos HTTP no prueban teclado, SecureStore ni navegación nativa.
- Las pruebas web emitieron avisos de React sobre actualizaciones fuera de act en el recorrido integrado, sin fallos de prueba. Gradle emitió avisos de APIs/SDK obsoletos; el build terminó con código cero.
- El APK entregado es de pruebas por USB/API local y usa firma de desarrollo; no corresponde a una distribución de producción.
- Los límites de solicitudes permanecen en memoria por proceso, como en la implementación anterior. Antes de usar varias instancias se necesita un almacenamiento compartido.

## Preparación y correcciones de entorno

La copia de revisión reutilizó dependencias por enlaces, por lo que TypeScript requirió preserveSymlinks para emitir declaraciones. La compilación normal en el repositorio principal pasó. La primera verificación Android se lanzó antes de terminar shared y se repitió después, aprobada. La copia corta del APK necesitó los tsconfig del paquete compartido; se incorporaron y Gradle terminó correctamente. Un smoke Vite en la copia de revisión no pudo escribir su caché enlazada; se repitió correctamente en el repositorio principal con el permiso del sistema de archivos.
