# Análisis de consistencia y resultado: fase 1
Fecha: 2026-10-20. Implementación local verificada; entrega Gmail real pendiente.

## Cobertura documental y de implementación
- FR-001/006/007: shared/auth.ts, auth.service.ts, user.service.ts, auth-http.test.ts.
- FR-002/004: generación crypto, HMAC, expiresAt y CAS; otp.test.ts.
- FR-003/005: generación y versión; auth-concurrency.test.ts, incluido reenvío durante lectura.
- FR-008: middleware/auth.ts, me.routes/controller y casos JWT en auth-http.test.ts.
- FR-009: validate.ts, auth-rate-limit.ts y casos HTTP de límites/entradas/CORS.
- FR-010: EmailSender y proveedores; configuración, envío fallido y rollback de generación.
- FR-011: serializers explícitos, errores seguros, no-store y contratos compartidos.
- FR-012: 14 pruebas, tipos de código y tests, smoke HTTP real del servidor compilado.

## Resultados ejecutados
Node v24.22.0, TypeScript 6.0.3 y MongoDB 9.0.2.
npm run build: aprobado.
npm test: aprobado; revisión estricta de tipos de tests y 14/14 casos.
npm run test:smoke: aprobado; recorrido HTTP completo en 1186 ms.
npm audit --omit=dev: cero vulnerabilidades reportadas en el lockfile comprobado.
.check-prerequisites de Spec Kit reconoce diseño y tareas; sin hooks de extensión configurados.

## Criterios de éxito
SC-001: smoke menor a dos minutos, 1186 ms.
SC-002: código vencido, usado y quinto fallo rechazados.
SC-003: diez verificaciones concurrentes: un 200 y nueve 401.
SC-004: diez upserts concurrentes de primer acceso conservan una identidad y una cuenta.
SC-005: serializer/contratos, errores y recorridos no exponen OTP, hash o secretos;
sin credencial /me rechaza. OTP solo se captura en memoria en test y se muestra
en la consola de desarrollo cuando no hay SMTP, como exige el alcance.

## Ajustes de diseño
Nodemailer se fijó en rango ^10.1.7 y tipos ^8.0.2 al detectar avisos de seguridad
en la versión inicial. Usuario y serializer tienen archivos propios para evitar duplicación.
ClockStore de express-rate-limit permite reloj determinista y declara localKeys=true;
no se silenció la validación de conteo doble. Se ignora únicamente X-Forwarded-For
en la validación del limitador porque trust proxy=false usa siempre la IP del socket.

## Limitaciones
Gmail real no probado: faltan credenciales. T025 se completa registrando ese bloqueo,
según su criterio explícito; no representa una entrega de email real comprobada.
Límites IP/email en memoria, sin revocación JWT y sin transacción OTP-usuario:
fallo tras consumo exige otro código, documentado.
No hay frontend ni fase 2 iniciada.
El sandbox impidió symlinks de workspaces: se verificó con copia local del paquete shared
compilado en node_modules; instalación normal con npm ci queda para PowerShell fuera del sandbox.
npm ls no es fiable en esa instalación temporal; no se presenta como comprobado.
No se crearon commits ni se enviaron credenciales a terceros.

