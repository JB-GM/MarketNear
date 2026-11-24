# Feature Specification: Web MarketNear
**Feature Branch**: Sin rama | **Created**: 2026-10-20
**Status**: Implementada y verificada automáticamente; revisión visual real pendiente.
**Input**: «empieza»: fase 6 completa, web local sobre fases1–5.
## User Scenarios & Testing
### User Story 1 - Acceder y elegir zona (Priority: P1)
Como vecino entro con correo/código y completo nombre/zona antes de explorar.
**Why this priority**: Identidad y privacidad sostienen todos los flujos.
**Independent Test**: Correo->código->perfil->feed, recarga y salida.
**Acceptance Scenarios**:
1. **Given** sin sesión, **When** entro, **Then** solicito/verifico código con errores visibles y reenvío controlado.
2. **Given** perfil incompleto, **When** entro, **Then** debo guardar nombre/zona antes de explorar; sin GPS.
3. **Given** sesión válida, **When** recargo, **Then** vuelvo a verificar acceso; al salir se retiran datos privados de pantalla.
### User Story 2 - Explorar y publicar (Priority: P1)
Busco cerca, filtro y gestiono mis publicaciones con fotos.
**Why this priority**: Experiencia principal del marketplace.
**Independent Test**: Publicar con foto, filtrar, detalle, editar/cerrar/retirar propia.
**Acceptance Scenarios**:
1. **Given** perfil completo, **When** exploro, **Then** veo publicaciones reales con precio, zona/rango y filtros categoría/tipo/distancia/texto, y puedo cargar más sin duplicados.
2. **Given** formulario válido, **When** publico/edito, **Then** guardo artículo/servicio, precio numérico o a convenir y hasta tres fotos; error de foto no duplica la publicación guardada.
3. **Given** publicación propia, **When** gestiono, **Then** puedo editar, cerrar/reabrir y retirar con confirmación; para ajena solo contactar/reportar/ver reseñas.
### User Story 3 - Conversar y valorar (Priority: P1)
Contacto vendedor, converso, completo como vendedor y reseño contraparte.
**Why this priority**: Une descubrimiento y experiencia real.
**Independent Test**: Dos sesiones, contacto->mensaje->eliminar propio->completar->reseñar->consultar reputación/reportar.
**Acceptance Scenarios**:
1. **Given** publicación ajena activa, **When** contacto, **Then** abro el mismo chat existente o uno nuevo y veo mis chats paginados.
2. **Given** conversación abierta en pantalla, **When** otro envía/retira, **Then** cambios aparecen por consultas cada4s, sin duplicados ni pérdida al paginar; conservar marcador eliminado.
3. **Given** interacción completada, **When** reseño, **Then** valoro contraparte una vez y puedo consultar promedio/lista recibida.
4. **Given** publicación ajena, **When** reporto motivo, **Then** veo confirmación privada sin prometer sanciones.
### Edge Cases
Sesión caducada/401 tardío, red caída, datos inválidos,429, recurso retirado, precio0, imagen inválida/subida parcial, navegación durante carga, reinicio API durante polling, lista vacía, comentarios/textos largos o HTML, doble envío.
## Requirements
### Functional Requirements
- **FR-001**: Acceso OTP con validación compartida, solicitud/reenvío y verificación, espera visible; sin OTP en URL/almacenamiento.
- **FR-002**: Persistir sesión solo por pestaña cuando sea posible; validar con servidor al recargar, limpiar al salir/401 vigente y evitar que respuestas antiguas repueblen datos o cierren nueva sesión.
- **FR-003**: Perfil obligatorio con nombre/zona fija editable; sin GPS ni datos de ubicación de terceros.
- **FR-004**: Feed real con búsqueda/filtros/paginación y estados carga/error/vacío; mostrar rangos, precio a convenir o MXN e imágenes disponibles, sin inventar publicaciones.
- **FR-005**: Crear/editar/gestionar propias, escoger zona publicada, precio0/null y hasta3 imágenes2MiB jpg/png/webp; permitir retirar fotos. Si guardar texto funciona y subir falla, mostrar publicación guardada y permitir corregir fotos sin crear otra.
- **FR-006**: Detalle con acciones por propietario/estado; contacto idempotente, retiro confirmado, reporte con motivo y acuse, acceso a reseñas del vendedor.
- **FR-007**: Chats propios paginados y conversación por consultas cada4s; cursor/epoch del servidor, drenar páginas, mezclar porID, reset completo y borrados. Detener consultas al navegar/salir y no superponer peticiones.
- **FR-008**: Enviar texto validado, eliminar solo propio con confirmación, completar solo vendedor; chat persiste si publicación se retira y conserva contexto de no disponible.
- **FR-009**: Reseñar contraparte solo tras completar, rating1..5/comment opcional300, explicar conflicto ya existente; consultar recibidas con promedio global/paginación.
- **FR-010**: Todas las respuestas y entradas usan contratos compartidos, errores seguros con espera429, sin auto-reintentar escrituras; texto usuario se muestra como texto, nunca HTML.
- **FR-011**: Interfaz en español, semántica/teclado/foco/etiquetas/contraste, diseño adaptable320px o más, navegación clara y estados de éxito/error accesibles.
- **FR-012**: Compilar/verificar tipos, pruebas de cliente/polling/formularios y regresión API; recorrido reproducible real de dos cuentas. Documentar por separado evidencia de navegador y limitaciones.
### Key Entities
Sesión de pestaña; perfil propio; filtros/página; publicación/borrador/fotos; conversación/cursor; reseña/reporte. Son proyecciones de datos existentes, no nuevas entidades persistidas en servidor.
## Success Criteria
### Measurable Outcomes
- **SC-001**: Usuario nuevo puede completar acceso/perfil/publicación y contactar desde otra cuenta sin comandos de API.
- **SC-002**: Cambios de mensaje y borrados aparecen tras siguiente consulta exitosa; diez cambios con páginas pequeñas no duplican ni pierden IDs.
- **SC-003**: Recorrido de reseñar/reportar y gestionar fotos probado; las56 pruebas API previas siguen aprobadas.
- **SC-004**: Recarga/salida/navegación no muestran datos de otra sesión; formularios y navegación operables por teclado, sin desbordamiento horizontal por diseño desde320px.
## Assumptions
Solo local con API/Mongo existentes. Sin nube, pagos, envío, admin, Android ni SMTP nuevo. Sin sesión no se muestra feed privado; onboarding precede exploración. Datos de pruebas aislados, sin poblar base real. Desconexión permite reintento explícito. Sesión de pestaña legible por JavaScript no protege contra XSS; contenido siempre escapado.
