# Feature Specification: Acceso con código por email

**Feature Branch**: No creada; seguimiento por .specify/feature.json.
**Created**: 2026-10-20
**Status**: Implementado y verificado localmente; entrega Gmail real pendiente.
**Input**: Reiniciar MarketNear desde cero, con lo indispensable y Spec Kit. Fase 1: OTP.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrarme o entrar (Priority: P1)
Como visitante solicito un código por email y lo verifico para entrar sin contraseña.
**Why this priority**: Identifica al usuario y habilita el resto del producto.
**Independent Test**: Email nuevo entra; otro acceso conserva la identidad.
**Acceptance Scenarios**:
1. **Given** un email válido nuevo o existente, **When** solicito código,
   **Then** obtengo la misma confirmación pública y recibo seis dígitos.
2. **Given** código vigente, **When** lo verifico antes de diez minutos,
   **Then** obtengo sesión de siete días y cuenta con email verificado.
3. **Given** cuenta existente, **When** entro otra vez, **Then** no se duplica.

### User Story 2 - Reintentar con límites seguros (Priority: P1)
Como usuario puedo pedir otro código sin permitir reutilización ni intentos ilimitados.
**Why this priority**: Los límites de acceso son parte del MVP.
**Independent Test**: Comprobar reenvío, vencimiento, cinco fallos y concurrencia.
**Acceptance Scenarios**:
1. **Given** un código activo, **When** pido otro permitido,
   **Then** el anterior queda inválido.
2. **Given** cinco fallos, **When** presento el código correcto,
   **Then** se rechaza hasta pedir otro permitido.
3. **Given** un código usado o vencido, **When** lo verifico,
   **Then** recibo el mismo rechazo que para incorrecto o inexistente.
4. **Given** diez verificaciones concurrentes correctas, **When** se procesan,
   **Then** solo una puede dar sesión.
5. **Given** exceso de solicitudes, **When** alcanzo los límites,
   **Then** se frena temporalmente sin revelar si existe cuenta.

### User Story 3 - Consultar mi identidad (Priority: P2)
Como usuario autenticado consulto mi identidad para demostrar que la sesión funciona.
**Why this priority**: Verifica acceso protegido sin incluir edición de perfil.
**Independent Test**: Consulta con sesión válida y rechazo sin ella.
**Acceptance Scenarios**:
1. **Given** sesión válida, **When** consulto identidad, **Then** veo solo mis datos permitidos.
2. **Given** sesión ausente, alterada o vencida, **When** consulto, **Then** se rechaza.
3. **Given** que retiro la credencial del cliente, **When** consulto sin ella,
   **Then** se rechaza. Esto no revoca copias de la credencial emitida.

### Edge Cases
- Ceros iniciales; email con espacios exteriores y mayúsculas.
- Código vencido todavía almacenado; no depender de limpieza automática.
- Dos solicitudes o dos primeros registros simultáneos.
- Reenvío concurrente con verificación: el código reemplazado antes del consumo no sirve.
- SMTP o almacenamiento caídos; no emitir sesión sin validar.
- Objetos y operadores donde se esperan cadenas, campos extra, cuerpo excesivo.
- Reinicio del proceso: cuentas persisten; límites por IP en memoria se reinician.

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: Normalizar email y usar el mismo flujo para registro y login.
- **FR-002**: Código de seis dígitos con ceros iniciales, vigente diez minutos.
- **FR-003**: Un solo código activo por email; reenvío permitido reemplaza el anterior.
- **FR-004**: Cinco verificaciones fallidas como máximo; el quinto fallo bloquea.
- **FR-005**: Uso único incluso ante verificaciones simultáneas.
- **FR-006**: Solicitud idéntica para email nuevo/existente; rechazo de código idéntico
  para inexistente, incorrecto, usado, agotado o vencido.
- **FR-007**: Cuenta única por email y verificada solo después de código correcto.
- **FR-008**: Sesión de siete días y consulta protegida de identidad.
- **FR-009**: Validación estricta y límites por IP y por email.
- **FR-010**: Email real o consola solo en desarrollo sin SMTP; nunca código en respuesta.
- **FR-011**: No persistir código claro ni exponer secretos, ubicación o errores internos.
- **FR-012**: Pruebas automatizadas de seguridad y recorrido local reproducible.

### Key Entities *(include if feature involves data)*
- Usuario: identidad estable, email único verificado y creación.
- Código de acceso: email, comprobante no reversible, vencimiento, intentos y generación.
- Sesión: identidad con vigencia limitada.

## Success Criteria *(mandatory)*

### Measurable Outcomes
- **SC-001**: Flujo local de solicitar, verificar y consultar identidad en menos de dos
  minutos usando consola, con el servidor ya iniciado.
- **SC-002**: Rechazar todos los casos probados de código vencido, usado y agotado.
- **SC-003**: Exactamente una sesión de diez verificaciones concurrentes correctas,
  con almacenamiento y cuenta disponibles.
- **SC-004**: Primeros accesos concurrentes no crean cuentas duplicadas.
- **SC-005**: Ninguna respuesta de aceptación contiene OTP, secretos, coordenadas o trazas;
  sin credencial nunca se obtiene identidad.

## Assumptions
- Aplicación local de un proceso; no proxies ni nube.
- SMTP real requiere contraseña de aplicación del usuario.
- Fallo de infraestructura puede dar error genérico independiente de existencia de cuenta.
  No se promete igualdad de tiempos observables.
- Reenvío no revoca sesiones previas; no hay revocación ni endpoint logout.
- Nombre y zona quedan pendientes de fase 2. Fuera de alcance: perfil editable, zonas, web y móvil.

