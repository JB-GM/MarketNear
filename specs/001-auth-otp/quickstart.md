# Quickstart: auth OTP local
Estado: fase 1 implementada; consola de desarrollo verificada. Gmail real pendiente.

## Preparación
Windows, PowerShell, Node 24 y MongoDB 9 activos. Desde la raíz:
```powershell
npm ci
npm run setup:local
npm run dev
```
Las dependencias y .env ya existen en esta copia; basta npm run dev.
setup:local genera dos secretos distintos de 32 bytes en hex, sin imprimirlos, y no
sobrescribe .env. No copiar .env.example encima de un .env configurado.
Mongo URI por defecto: mongodb://127.0.0.1:27017/marketnear.
Origen web permitido: localhost:5173 y 127.0.0.1:5173.
Todo escucha en loopback; sin SMTP solo development usa consola.

## Recorrido PowerShell
En una segunda terminal:
```powershell
Invoke-RestMethod http://127.0.0.1:3000/health
$email = Read-Host 'Tu email'
$body = @{ email = $email } | ConvertTo-Json -Compress
Invoke-RestMethod http://127.0.0.1:3000/api/auth/request-otp -Method Post -ContentType 'application/json' -Body $body
$code = Read-Host 'Código de seis dígitos en la terminal del servidor'
$body = @{ email = $email; code = $code } | ConvertTo-Json -Compress
$session = Invoke-RestMethod http://127.0.0.1:3000/api/auth/verify-otp -Method Post -ContentType 'application/json' -Body $body
Invoke-RestMethod http://127.0.0.1:3000/api/me -Headers @{ Authorization = "Bearer $($session.accessToken)" }
```
Esperado: health 200, request 202, verify 200 y /me 200 con tu email.
Repetir verify con mismo código: 401. /me sin header: 401.
Pedir código inmediatamente: 429; esperar 60 segundos para reenvío.
Ctrl+C detiene el servidor. No compartir la sesión ni sus tokens.

## Verificación automatizada
```powershell
npm test
npm run test:smoke
npm audit --omit=dev
```
npm test compila shared/API, comprueba también los tipos de tests y ejecuta 14 casos.
Reloj inyectable evita esperas de diez minutos; EmailSender falso evita correo real.
Tests y smoke usan bases efímeras marketnear_test_<pid>_<aleatorio> y las eliminan
solo tras comprobar su nombre. No modifican ni borran marketnear.
MONGODB_TEST_URI solo permite Mongo local y base inicial marketnear_test.

## Gmail real
Editar apps/api/.env: SMTP_USER y SMTP_PASS juntos; contraseña de aplicación.
Reiniciar, pedir código y verificar desde el buzón propio.
Configuración parcial impide inicio. Producción sin SMTP también.
Fallo SMTP da 503 genérico y no deja el código fallido activo. No hay fallback a consola
si SMTP configurado falla. Falta verificar entrega real con credenciales del usuario.

## Evidencia ejecutada el 2026-10-20
- Node v24.22.0, TypeScript 6.0.3, MongoDB 9.0.2.
- build: aprobado; tests: 14/14 aprobados (última ejecución aproximadamente 5,1 s).
- servidor compilado en proceso separado, HTTP real y puerto efímero:
  health 200, request 202, verify 200, /me 200, reuso 401 y sin token 401; 1186 ms.
- diez verificaciones correctas simultáneas: una sesión; nueve rechazos.
- reenvío durante lectura bloquea consumo de la generación vieja.
- diez fallos concurrentes no superan cinco; vencimiento exacto rechazado sin esperar TTL.
- usuario normalizado, reingreso y primeros accesos concurrentes sin duplicación.
- JWT firmado válido permitido; incorrecto, vencido, sin exp, iss/aud/alg inválidos rechazados.
- IP/email/cooldown, CORS, NoSQL, JSON inválido y cuerpo excesivo comprobados.
- fallo SMTP viejo no borra nueva generación; error público no revela credenciales.
- npm audit --omit=dev: cero vulnerabilidades reportadas.
- apps/api/.env generado con secretos aleatorios sin mostrarlos.
- Gmail real NO EJECUTADO: faltan credenciales.

## Instalación dentro del sandbox
La sesión bloqueó symlinks/junctions de npm workspaces. Se generó package-lock normal
y se instalaron dependencias sin enlaces para verificar; dist de shared se copió localmente
a node_modules/@marketnear/shared. Esto no duplica fuentes ni cambia contratos.
npm ls puede fallar con esa disposición. Fuera del sandbox usar npm ci normalmente.
Si se modifica shared aquí, reconstruir y actualizar su copia local o reinstalar con enlaces
desde PowerShell fuera del sandbox antes de probar consumidores.

