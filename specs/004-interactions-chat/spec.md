# Feature Specification: Interacciones y chat de texto
**Created**: 2026-10-20
**Feature Branch**: Sin rama creada; specs/004-interactions-chat.
**Status**: Implementado y verificado localmente.
**Input**: «siguiente»: fase 4 del MVP MarketNear.

## User Scenarios & Testing *(mandatory)*
### User Story 1 - Contactar a un vendedor (Priority: P1)
Como comprador con perfil completo inicio una conversación sobre una publicación activa
y puedo encontrarla después en mis chats.
**Why this priority**: Conecta comprador y vendedor sin pagos ni transacciones.
**Independent Test**: Iniciar interacción y consultar listado de ambos participantes.
**Acceptance Scenarios**:
1. **Given** publicación activa ajena, **When** contacto, **Then** se crea una interacción abierta.
2. **Given** que ya contacté, **When** repito incluso simultáneamente,
   **Then** recupero la misma interacción, sin duplicados ni reapertura.
3. **Given** publicación propia o no disponible para nuevos contactos,
   **When** intento iniciar, **Then** se rechaza.
4. **Given** interacción existente, **When** se cierra o retira publicación,
   **Then** el chat y su registro permanecen.
### User Story 2 - Conversar y retirar mis mensajes (Priority: P1)
Como participante envío texto, recibo cambios mediante consultas periódicas y puedo retirar
solo mis mensajes sin borrar la interacción.
**Why this priority**: Es el canal mínimo de comunicación.
**Independent Test**: Dos participantes intercambian textos; un tercero no puede acceder.
**Acceptance Scenarios**:
1. **Given** conversación propia, **When** envío texto válido,
   **Then** queda con mi autoría y se entrega al otro participante.
2. **Given** que consulto cambios cada cuatro segundos,
   **When** hay nuevos textos o eliminaciones, **Then** los recibo sin perder cambios
   del mismo milisegundo ni eliminaciones de mensajes antiguos.
3. **Given** mensaje propio, **When** lo retiro, **Then** su texto deja de entregarse y
   ambos reciben la marca de eliminación; repetir retirada no causa error.
4. **Given** mensaje ajeno o conversación de terceros,
   **When** intento escribir, leer o retirar, **Then** se rechaza según autorización.
5. **Given** exceso de solicitudes o texto inválido, **When** envío,
   **Then** se limita o rechaza sin crear mensaje.
### User Story 3 - Completar la interacción (Priority: P1)
Como vendedor marco una interacción completada, conservando conversación e identidad.
**Why this priority**: Prepara la condición para reseñas de fase 5.
**Independent Test**: Vendedor completa, comprador no puede; repetir conserva resultado.
**Acceptance Scenarios**:
1. **Given** interacción abierta, **When** vendedor completa, **Then** estado pasa a completada.
2. **Given** interacción completada, **When** se repite, **Then** no cambia su fecha original.
3. **Given** todos los mensajes retirados, **When** consulto mis interacciones,
   **Then** la interacción permanece y conserva el estado.

### Edge Cases
ID inválido, sesión ausente, perfil inicial incompleto, autoconversación, doble contacto,
retirada/cierre concurrentes con contacto, texto vacío/501 caracteres/campos de imágenes,
empates temporales, escritura lenta frente a otra, borrado de texto antiguo tras avanzar,
reintento de delete, reinicio de servidor, paginación y publicación retirada.

## Requirements *(mandatory)*
### Functional Requirements
- **FR-001**: Crear una única interacción por publicación/comprador; identidad y vendedor son del servidor.
- **FR-002**: Primer contacto exige comprador distinto del vendedor, perfil completo y publicación
  activa al aceptar; un contacto existente se recupera sin reabrir ni depender del estado posterior.
- **FR-003**: Listar solo interacciones propias, con contraparte/nombre y contexto no sensible.
- **FR-004**: Solo participantes leen/envían; textos trim 1..500, sin controles salvo
  tabulaciones/saltos de línea y sin imágenes/campos extra.
- **FR-005**: Consultas periódicas de cambios deben incluir textos nuevos y eliminaciones, con
  páginas acotadas y sin perder cambios confirmados por empates temporales en un proceso.
- **FR-006**: Solo autor retira mensaje; borrado lógico idempotente, texto público null y
  marca de eliminación; no borrar nunca la interacción.
- **FR-007**: Solo vendedor completa; transición idempotente y persistente, sin reapertura.
- **FR-008**: Lectura/conversación persisten tras cerrar/retirar publicación o completar interacción.
- **FR-009**: Limitar mensajes por usuario/IP y validar cuerpo, parámetros y consulta con contrato compartido.
- **FR-010**: No devolver coordenadas, emails ni zona privada de participantes; errores seguros.
- **FR-011**: Reanudar polling tras reinicio debe permitir sincronización completa; no usar hora
  del cliente como avance ni omitir cambios por guardados fuera de orden.
- **FR-012**: Probar seguridad, concurrencia, límites, persistencia y recorrido HTTP real.

### Key Entities *(include if feature involves data)*
Interacción: publicación, comprador, vendedor, estado abierta/completada y fechas.
Mensaje: interacción, autor, texto, creación, última modificación y marca de eliminación.
Sin pagos, historial de transacciones, reseñas ni archivos en el chat.

## Success Criteria *(mandatory)*
### Measurable Outcomes
- **SC-001**: Diez contactos simultáneos devuelven un único ID y registro.
- **SC-002**: Enviar, recibir, retirar y completar puede demostrarse en menos de dos minutos.
- **SC-003**: Todos los accesos ajenos probados se rechazan y no modifican mensajes/interacciones.
- **SC-004**: Cambios con reloj congelado y escritura retrasada se recuperan sin pérdidas;
  eliminar un mensaje antiguo aparece en el siguiente polling.
- **SC-005**: Tras retirar todos los mensajes y la publicación persiste la misma interacción.

## Assumptions
Aplicación local de un único proceso escritor. No ejecutar dos instancias de API sobre la
misma base si se quiere conservar la garantía de orden de cambios del chat.
Chat existente no requiere volver a completar perfil y permite mensajes tras completarse.
Completar no cierra la publicación automáticamente. Eliminar texto conserva metadatos de mensaje.
Polling recomendado cada 4s; páginas con pendientes se drenan sin esperar. UI web será fase 6;
esta fase incluye guía y observador de terminal. Reinicios cambian epoch de sincronización.

