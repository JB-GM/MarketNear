# Feature Specification: Reseñas y reportes
**Feature Branch**: Sin rama; specs/005-reviews-reports.
**Created**: 2026-10-20
**Status**: Implementada y verificada localmente.
**Input**: «siguiente»: fase 5 del MVP.

## User Scenarios & Testing *(mandatory)*
### User Story 1 - Reseñar contraparte (Priority: P1)
Como participante valoro a mi contraparte después de completar la interacción.
**Why this priority**: Permite compartir experiencias entre participantes.
**Independent Test**: Completar y reseñar desde ambas cuentas.
**Acceptance Scenarios**:
1. **Given** interacción completada, **When** cada participante reseña, **Then** se guarda una por autor dirigida a la contraparte.
2. **Given** reseña guardada, **When** repito mismo contenido, **Then** recupero la misma; contenido distinto se rechaza.
3. **Given** interacción abierta o ajena, **When** reseño, **Then** se rechaza sin guardar.

### User Story 2 - Consultar reputación (Priority: P1)
Como usuario con sesión consulto reseñas recibidas por cualquier usuario existente.
**Why this priority**: Ofrece contexto sin revelar datos privados.
**Independent Test**: Recorrer páginas y verificar promedio global y privacidad.
**Acceptance Scenarios**:
1. **Given** reseñas recibidas, **When** consulto, **Then** veo autor, calificación, comentario, fecha, total y promedio de todas las recibidas.
2. **Given** usuario sin reseñas, **When** consulto, **Then** lista vacía, total cero y promedio sin valor.
3. **Given** publicación retirada, **When** consulto, **Then** reseñas siguen disponibles.

### User Story 3 - Reportar publicación (Priority: P1)
Como usuario con sesión reporto una publicación ajena por motivo predefinido.
**Why this priority**: Registra señales de abuso para revisión posterior.
**Independent Test**: Diez reportes concurrentes producen un registro privado.
**Acceptance Scenarios**:
1. **Given** publicación ajena visible, **When** reporto, **Then** recibo acuse sin exponer otros reportes.
2. **Given** reporte previo, **When** repito con cualquier motivo válido, **Then** recibo mismo acuse y persiste el primer motivo.
3. **Given** publicación propia o retirada, **When** intento reportar por primera vez, **Then** se rechaza.

### Edge Cases
- Concurrencia, reintento distinto, calificación decimal/fuera de rango, comentario vacío/excesivo/controles.
- IDs inválidos/inexistentes, identidad falsificada, operadores y consultas repetidas.
- Perfil posteriormente incompleto, mensajes retirados, publicación cerrada o retirada.
- Fallo de almacenamiento no produce éxito; ráfagas reciben límite temporal.

## Requirements *(mandatory)*
### Functional Requirements
- **FR-001**: Solo participantes de interacción completada crean reseñas; destinatario determinado por el sistema como la contraparte.
- **FR-002**: Una reseña por interacción/autor; reintento idéntico devuelve la misma, distinto se rechaza. Sin editar ni eliminar.
- **FR-003**: Calificación entera 1..5; comentario opcional trim máximo 300, vacío equivale a ausencia. Sin controles salvo tabulación y saltos de línea.
- **FR-004**: Usuarios con sesión consultan reseñas recibidas de usuario existente, páginas 1..50 (20 por defecto), recientes por identificador; total/promedio global a dos decimales, promedio sin valor cuando total cero.
- **FR-005**: Respuestas solo incluyen IDs públicos de reseña/usuario, nombres, calificación, comentario y fecha; nunca interacción, publicación, correo, zona o coordenadas.
- **FR-006**: Reportar publicación ajena existente no retirada, incluso cerrada; motivos spam, fraude, contenido_inapropiado u otro; sin texto libre ni perfil completo obligatorio.
- **FR-007**: Un reporte por publicación/reportante; primer motivo persiste. Reintentos válidos devuelven mismo acuse, incluso tras retirar publicación. Sin lectura pública de reportes.
- **FR-008**: Reportes/reseñas sobreviven a retirar publicación; reseñar no exige completar perfil otra vez. Reportar no cambia estado ni elimina publicación.
- **FR-009**: Validación estricta de cuerpo, ID y consulta; rechazar identidades del cliente. Auth obligatoria, errores seguros, límites por usuario/IP.
- **FR-010**: Probar concurrencia, permisos, límites, paginación, promedio, privacidad, persistencia y recorrido real con dos cuentas; regresión de fases anteriores.
### Key Entities
- **Reseña**: interacción, autor, destinatario, calificación, comentario opcional, fecha.
- **Reporte**: publicación, reportante, motivo, fecha; registro privado sin gestión administrativa.

## Success Criteria *(mandatory)*
### Measurable Outcomes
- **SC-001**: Diez reseñas simultáneas del mismo autor generan un registro; ambos participantes pueden valorar por separado.
- **SC-002**: Diez reportes simultáneos del mismo usuario generan un registro y ningún cambio de estado de publicación.
- **SC-003**: Páginas pequeñas entregan cada reseña una vez; total/promedio incluyen todas las recibidas.
- **SC-004**: Todos los intentos ajenos se rechazan y datos privados se omiten en los escenarios; recorrido completo aprobado.

## Assumptions
- Fases 1–4 disponibles; completar es terminal, participantes inmutables e interacciones persistentes.
- Reseñas visibles con sesión; nombre actual del perfil. Promedio y página pueden reflejar instantes distintos ante inserciones; sin snapshot global.
- Reportes solo se registran: sin panel, notificaciones, sanciones ni retirada automática. Visibilidad comprobada al aceptar nuevo reporte; retiro posterior no lo invalida.
- Interfaz web y móvil fuera de fase 5.
