# Tasks: Auth OTP
**Input**: specs/001-auth-otp/{spec,plan,research,data-model}.md y contracts/auth.md.
**Prerequisites**: Diseño implementado; verificación local aprobada. SMTP real pendiente, registrado en T025.
**Tests**: Obligatorios por FR-012 y constitución. Escribir pruebas y verlas fallar antes
de implementar su comportamiento. No marcar tareas por haberlas documentado.
**Organization**: Historias US1/US2/US3. Los subapartados siguientes pertenecen todos
a la fase 1 del producto.

## Phase 1: Setup
- [x] T001 Crear workspaces, scripts build/dev/test y lockfile en package.json y package-lock.json; comprobar versiones solicitadas.
- [x] T002 Configurar ESM, NodeNext y strict en tsconfig.base.json, apps/api/tsconfig.json y packages/shared/tsconfig.json.
- [x] T003 Crear contrato @marketnear/shared en packages/shared/package.json, src/auth.ts y src/index.ts: requests/responses estrictas; email válido normalizado máximo 254; code string seis dígitos.
- [x] T004 Configurar secretos ignorados y .env.example sin secretos en .gitignore y apps/api/.env.example.

## Phase 2: Foundational
- [x] T005 Validar env, secretos separados y SMTP completo/ausente en apps/api/src/config/env.ts.
- [x] T006 Conectar Mongo y esperar índices antes de listen en apps/api/src/config/database.ts y apps/api/src/server.ts; shutdown ordenado.
- [x] T007 Crear Helmet, CORS restringido, JSON 100 KB, health y errores seguros en apps/api/src/app.ts y middleware/error.ts.
- [x] T008 Implementar validación shared en apps/api/src/middleware/validate.ts; rechazar objetos, campos extra y operadores.
- [x] T009 Preparar node:test, supertest y DB marketnear_test protegida en apps/api/tests/helpers.ts; reloj y EmailSender inyectables.

## Phase 3: US1 Entrar (P1)
**Goal**: Solicitud, envío y verificación exitosos sin duplicar usuarios.
**Independent Test**: Primer y segundo acceso conservan identidad; SMTP falso no sale a red.
- [x] T010 [US1] Escribir pruebas de normalización, contrato y primer/segundo login en apps/api/tests/auth-http.test.ts (FR-001/006/007/010).
- [x] T011 [P] [US1] Crear users en apps/api/src/modules/users/user.model.ts: email único máximo 254, emailVerified boolean, name/zoneId null y createdAt Date inmutable.
- [x] T012 [P] [US1] Crear otps en apps/api/src/modules/auth/otp.model.ts: email único máximo 254, codeHash hex 64, generation UUID, version entero >=0, attempts entero 0..5, expiresAt Date; TTL expireAfterSeconds=0.
- [x] T013 [US1] Crear interfaz y proveedores en apps/api/src/email/email-sender.ts, smtp-email-sender.ts y console-email-sender.ts; consola solo development sin SMTP, timeout y fallo genérico.
- [x] T014 [US1] Implementar emisión crypto/HMAC, reemplazo y consumo CAS antes de JWT en apps/api/src/modules/auth/auth.service.ts; emisión +600s, generation/version, comparación constante, upsert usuario único y JWT HS256 604800s con iss/aud.
- [x] T015 [US1] Crear request-otp/verify-otp en apps/api/src/modules/auth/auth.controller.ts y auth.routes.ts; serialización explícita, no-store y códigos HTTP del contrato.

## Phase 4: US2 Límites y concurrencia (P1)
**Goal**: Reenvío invalida anterior, quinto fallo bloquea y consumo es único.
**Independent Test**: Servicio con código preparado demuestra límites sin interfaz.
- [x] T016 [US2] Escribir pruebas con reloj de ceros, diez minutos exactos y cinco fallos en apps/api/tests/otp.test.ts (FR-002/004/011).
- [x] T017 [P] [US2] Escribir carrera de diez verificaciones, reenvío/fallos concurrentes, upsert duplicado y fallo SMTP con nueva generación en apps/api/tests/auth-concurrency.test.ts (FR-003/005/007/010).
- [x] T018 [US2] Completar CAS de fallo/consumo/reenvío y recuperación E11000 en apps/api/src/modules/auth/auth.service.ts; revisar filtros fecha, attempts, generation y version sin pérdidas de incrementos.
- [x] T019 [US2] Implementar stores separados con purga en apps/api/src/middleware/auth-rate-limit.ts: request 10/15min/IP y 5/h/email, cooldown 60s/email; verify 30/15min/IP y 20/15min/email, claves email HMAC.
- [x] T020 [US2] Probar límites exactos, 429/Retry-After, CORS, inyección, payload grande y errores sin fugas en apps/api/tests/auth-http.test.ts (FR-006/009/011); bind loopback, trust proxy false.

## Phase 5: US3 Identidad protegida (P2)
**Goal**: Sesión verificable mediante GET /api/me sin editar perfil.
**Independent Test**: Token de usuario preparado permite /me; ausente/alterado/vencido rechaza.
- [x] T021 [US3] Escribir pruebas JWT y serializer de identidad en apps/api/tests/auth-http.test.ts: algoritmo/issuer/audience incorrectos, expiración y usuario ausente (FR-008/011).
- [x] T022 [US3] Implementar Bearer y verify con HS256 explícito, sub válido, exp/iss/aud y lookup usuario en apps/api/src/middleware/auth.ts.
- [x] T023 [US3] Implementar GET /api/me y no-store en apps/api/src/modules/users/me.routes.ts y me.controller.ts según contracts/auth.md.

## Phase 6: Polish & Cross-Cutting Concerns
- [x] T024 Ejecutar build, tests y recorrido quickstart; registrar resultados reales SC-001..005 en specs/001-auth-otp/quickstart.md, sin cerrar si fallan.
- [x] T025 Verificar Gmail con credenciales del usuario o registrar bloqueo SMTP en specs/001-auth-otp/quickstart.md.
- [x] T026 Actualizar README.md y specs/001-auth-otp/analysis.md con estado real y trazabilidad; no avanzar a perfil sin cerrar fase 1.

## Dependencies & Execution Order
T001 → T002/T003/T004 → T005..T009 → US1 → US2 → US3 → T024..T026.
US2 usa modelos US1; US3 puede probarse con usuario/token preparado y depende del
contrato JWT. Para un desarrollador se ejecuta secuencialmente. Seguridad US2 no es opcional.
Pruebas de cada historia preceden a su implementación; ejecutar suite nuevamente tras cambios.

## Parallel Examples
US1: T011 y T012 operan archivos distintos; se pueden preparar juntos después de T010.
US2: T016 y T017 preparan pruebas distintas después de US1.
US3: mantener secuencial T021 → T022 → T023 para no adelantar contratos.
Las oportunidades no implican crear agentes automáticamente.

## Implementation Strategy
Completar infraestructura, demostrar US1, cerrar seguridad US2 y sesión US3.
US1 sola es un hito interno; el MVP auth requiere las tres historias y T024..T026.
No iniciar fase 2 del producto hasta la verificación completa.


