# Verificar cuentas con contraseña

1. Mantener MongoDB local activo. Desde la raíz ejecutar `npm run dev`; en otra terminal `npm run dev:web`.
2. Crear cuenta en la web o en Android: correo, contraseña de 12..128 caracteres y confirmación.
3. Introducir el código de seis dígitos recibido. Sin SMTP, exclusivamente en desarrollo, se consulta en la consola de la API. No hay sesión ni cuenta activada hasta confirmar.
4. Completar perfil, cerrar sesión y volver a entrar con correo y contraseña.
5. Usar «Olvidé mi contraseña», solicitar código y guardar la nueva contraseña. Volver a iniciar sesión. Verificar que las sesiones abiertas antes del cambio se rechazan y que el código usado no funciona otra vez.
6. Para una cuenta anterior, usar ese mismo flujo para crear la primera contraseña. Comprobar que conserva su perfil y publicaciones.

Reenvío: esperar 60 segundos; el código anterior deja de funcionar. Cada código dura diez minutos y permite cinco intentos erróneos. Si el correo ya existe, el registro no cambia su contraseña: usar recuperación.

## Correo real

El remitente actual es Gmail SMTP. Configurar localmente `SMTP_USER` y `SMTP_PASS` juntos en `apps/api/.env`; `SMTP_PASS` debe ser una contraseña de aplicación del remitente. No poner la contraseña habitual ni compartir `.env` por chat o Git. Reiniciar la API y verificar recepción tanto del código de confirmación como del de recuperación. No se configuraron credenciales ni se enviaron correos reales durante esta entrega.

Para generar esa contraseña, Gmail requiere verificación en dos pasos y una cuenta donde esta opción esté disponible: [guía oficial de Google](https://support.google.com/mail/answer/185833?hl=es).

## Android

La versión de pruebas es 0.1.2, código 3, ARM64, paquete `com.marketnear.android.test`. Usa la API local por USB: `adb reverse tcp:3000 tcp:3000`. Los APK anteriores usan rutas retiradas y deben actualizarse. La configuración de producción requiere una API HTTPS.

## Comprobaciones reproducibles

`npm test`, `npm run test:smoke`, `npm run test:web:smoke`, `npm run test:android`, `npm run test:android:smoke`. Utilizan bases temporales y no reinicializan la base de usuarios. Las pruebas automáticas no establecen recepción real en Gmail ni un recorrido en un teléfono.
