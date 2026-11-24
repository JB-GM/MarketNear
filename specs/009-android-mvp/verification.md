# Evidencia automatizada — 009

- `npm run build`: API y web compiladas.
- `npm run test:web`: 10 pruebas aprobadas; `npm run test:web:smoke` aprobada.
- `npm run test:android`: TypeScript y 4 pruebas aprobadas (origen de la API, expiración de sesión, errores y fusión de mensajes).
- `npm run test:android:smoke`: dos cuentas con OTP y perfil, publicación y subida de una foto, edición, búsqueda y conversación por HTTP con MongoDB temporal.
- Exportación Android desde el monorepo: bundle Hermes generado y una sola instancia de React verificada en el mapa de fuentes.
- APK interno ARM64 generado desde ruta corta de Windows: 26 933 510 bytes, firma APK v2 verificada, API mínima 24 y bundle incluido. SHA-256: `256DB67920C814640030CB248C13C2B608A7C26CE43C9E5272FB80756613C06F`.
- El recorrido HTTP no ejecuta el selector de imágenes nativo, SecureStore ni el ciclo de vida de una actividad Android. Falta recorrer la app instalada en un dispositivo conectado.

## Corrección de la subida en Android 0.1.1

- El teléfono recibió HTTP 200 de `/ready` por USB. El convertidor multipart de Expo reprodujo el error con el objeto basado solo en URI y conservó nombre, tipo y bytes con la interfaz de archivo.
- TypeScript y cuatro pruebas de Android aprobadas. La prueba HTTP confirmó la subida y descarga de una imagen con una API y una base de datos temporales. Gradle generó el APK ARM64 0.1.1.
- Para cerrar la prueba en el teléfono, edita la publicación que quedó guardada, elige una foto de la galería, guarda y verifica la imagen tras abrir de nuevo el detalle.
