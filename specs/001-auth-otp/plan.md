# Implementation Plan: Auth OTP
**Branch**: No creada (feature 001-auth-otp) | **Date**: 2026-10-20 | **Spec**: [spec.md](spec.md)
**Input**: specs/001-auth-otp/spec.md

## Summary
Crear base mínima del monorepo y auth OTP completo, sin frontend ni perfil editable.
Contrato Zod compartido, Mongo local, OTP HMAC y consumo atómico, JWT y EmailSender.

## Technical Context
**Language/Version**: Node 24 LTS, TypeScript 6, ESM y strict; comprobar disponibilidad al instalar.
**Primary Dependencies**: Express 5, Mongoose 9, Zod 4, Helmet, cors,
express-rate-limit, nodemailer, jsonwebtoken, dotenv; tsx y tipos para desarrollo.
**Storage**: MongoDB 9 local, instancia standalone compatible con operaciones de un documento.
**Testing**: node:test con tsx y supertest; base marketnear_test dedicada y reloj inyectable.
**Target Platform**: Windows, PowerShell, loopback 127.0.0.1.
**Project Type**: Servicio REST dentro de monorepo npm.
**Performance Goals**: Recorrido SC-001 menor a dos minutos; no prometer carga no medida.
**Constraints**: Un proceso, JSON 100 KB, sin Redis, transacciones multi-documento ni nube.
**Scale/Scope**: Tres endpoints auth/me y /health; usuarios y OTP solamente.

## Constitution Check
Antes de investigación: cinco principios respetados; sin excepciones.
Después del diseño: misma conclusión. Coordenadas ausentes; schemas únicos;
HMAC y consumo CAS; capas mínimas; pruebas obligatorias y estados honestos.
La integración Gmail cumple alcance local. No se afirma idoneidad para un despliegue futuro.

## Project Structure
### Documentation (this feature)
spec.md, plan.md, research.md, data-model.md, contracts/auth.md, quickstart.md,
tasks.md, checklists/requirements.md y analysis.md bajo specs/001-auth-otp.

### Source Code (repository root)
- package.json, package-lock.json, tsconfig.base.json, .gitignore y README.md.
- packages/shared/src/auth.ts y index.ts; package.json y tsconfig.json.
- apps/api/src/config/env.ts y database.ts.
- apps/api/src/middleware/error.ts, validate.ts, auth.ts y auth-rate-limit.ts.
- apps/api/src/modules/auth/{auth.routes,auth.controller,auth.service,otp.model}.ts.
- apps/api/src/modules/users/{user.model,me.routes,me.controller}.ts.
- apps/api/src/email/{email-sender,smtp-email-sender,console-email-sender}.ts.
- apps/api/src/{app,server}.ts y apps/api/.env.example.
- apps/api/tests/{otp,auth-http,auth-concurrency}.test.ts.
- apps/api/src/modules/users/{user.service,user.serializer}.ts.
- apps/api/tests/smoke.mjs y apps/api/tsconfig.tests.json.
- scripts/setup-local.mjs para generar secretos sin mostrarlos ni sobrescribir .env.
- apps/web y apps/mobile no se crean hasta sus fases.

**Structure Decision**: npm workspaces; build shared antes de API, resolución NodeNext,
exports de shared hacia dist. app sin listen permite pruebas HTTP; server conecta,
espera índices e inicia listen. Error handler al final.

## Diseño de seguridad
Generar randomInt(0, 1000000), padStart(6, '0'); HMAC SHA-256 con OTP_SECRET
sobre email normalizado + generation aleatoria + código. Comparar buffers de igual
longitud con timingSafeEqual. Nunca Math.random ni hash simple sin secreto.
Cada transición usa filtro por _id, generation, versión, expiresAt > ahora y attempts < 5.
Leer → comparar → CAS: fallo incrementa attempts y versión; éxito consume con deleteOne
condicional. Si otro cambio gana, volver a leer de forma acotada o rechazar; nunca emitir
JWT antes de que deleteOne confirme deletedCount=1. No reutilizar un estado leído.
Reenvío reemplaza atómicamente generation/hash/fecha/intentos; índice único email.
TTL solo limpia, no autoriza. Un error posterior a consumo exige solicitar otro código.
Crear/reutilizar usuario mediante upsert email único después del consumo; manejar E11000
sin duplicar. No hay transacción OTP-usuario: se acepta fallo cerrado si Mongo falla.

JWT HS256 con JWT_SECRET distinto a OTP_SECRET, mínimo 32 bytes de entropía cada uno,
sub ObjectId válido, exp siete días, iss marketnear-api y aud marketnear-clients.
Verificar firma, algoritmo, exp, iss, aud y existencia de usuario; nunca confiar en decode.
Token Bearer, no cookie automática; almacenamiento del cliente queda para fase web.

Límites propuestos: request 10/15min/IP y 5/h/email, más cooldown 60s/email;
verify 30/15min/IP y 20/15min/email, además de cinco fallos persistidos por código.
Aplicar IP antes de validar y email después de normalizar; stores separados con limpieza.
Usar clave HMAC del email para el store. Límites por IP/email en memoria se reinician
al reiniciar proceso; esto es aceptado solo para el MVP local de un proceso.
Bind loopback y trust proxy false. No aceptar X-Forwarded-For como identidad.
CORS permite únicamente http://localhost:5173 y http://127.0.0.1:5173.
Solicitudes sin Origin se permiten para CLI; CORS no reemplaza autorización.

SMTP completo usa Gmail y contraseña de aplicación. Configuración parcial es error al
arrancar. Sin SMTP solo development usa ConsoleEmailSender; producción falla.
Timeout de envío acotado; error genérico 503, invalidar solo generation fallida, sin
borrar un reenvío nuevo. No consultar existencia de usuario al solicitar código.

## Complexity Tracking
Sin violaciones constitucionales. generation y versión son necesarias para impedir
reuso, pérdida de incrementos y consumo de estados reemplazados. No añadir repositorios
genéricos, colas ni infraestructura externa.

## Resultado de implementación
Compilación y 14 pruebas aprobadas; smoke HTTP del servidor compilado aprobado.
Nodemailer ^10.1.7 y tipos ^8.0.2, actualizados por avisos de seguridad.
Gmail real pendiente de credenciales; ver quickstart.md y analysis.md.
Instalación de workspaces en el sandbox requirió copia del paquete shared compilado,
porque los enlaces Windows fueron bloqueados. Fuentes y lockfile conservan el monorepo.

