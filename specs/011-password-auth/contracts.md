# Contrato HTTP

Base `/api/auth`. JSON estricto, correo normalizado. `Cache-Control: no-store`.

- `POST /register`: `{email,password}` → 202 `{message: AUTH_CODE_MESSAGE}`. Misma respuesta si la cuenta ya existe; nunca cambia su contraseña. Reenviar repite esta solicitud con la contraseña elegida.
- `POST /verify-email`: `{email,code}` → 200 sesión (`accessToken`, `tokenType: Bearer`, `expiresIn: 604800`, `user`). Solo crea/activa la cuenta al consumir el desafío correcto.
- `POST /login`: `{email,password}` → 200 sesión. Contraseña errónea, correo ausente o cuenta sin verificar → 401 `INVALID_CREDENTIALS`.
- `POST /forgot-password`: `{email}` → 202 `{message: AUTH_CODE_MESSAGE}`. Solo envía a cuentas verificadas. Permite configurar contraseña de cuentas anteriores.
- `POST /reset-password`: `{email,code,password}` → 200 `{message: PASSWORD_RESET_MESSAGE}`; no inicia sesión. Invalida sesiones existentes e impide reutilizar el código.

Los mensajes exactos, tipos y esquemas se exportan desde `packages/shared/src/auth.ts`. Contraseña nueva: 12..128 caracteres, sin trim ni normalización. Código: seis dígitos. Códigos inválidos, vencidos, bloqueados, de otra finalidad o ya usados → 401 `INVALID_OTP`. Validación → 400; exceso de solicitudes → 429; fallo SMTP → 503; otros fallos internos → 500/503 sin detalles internos.

Límites compartidos para registro y recuperación: 10/IP/15 minutos, 5/correo/hora, reenvío cada 60 segundos. Verificación/restablecimiento: 30/IP/15 minutos y 20/correo/15 minutos. Login: 30/IP/15 minutos y 10/correo/15 minutos. Un único desafío activo por correo; reenviar o cambiar finalidad sustituye el anterior.

Las rutas `/request-otp` y `/verify-otp` ya no están disponibles (404). Los APK anteriores requieren actualización. Los JWT anteriores equivalen a versión de sesión cero; crear/restablecer contraseña los invalida.
