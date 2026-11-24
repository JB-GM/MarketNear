# Feature Specification: Publicaciones, imágenes y feed
**Created**: 2026-10-20
**Feature Branch**: Sin rama creada; specs/003-listings-feed.
**Status**: Implementado y verificado localmente. Evidencia en verification.md.
**Input**: «siguiente»: fase 3 del MVP MarketNear.

## User Scenarios & Testing *(mandatory)*
### User Story 1 - Publicar y administrar lo mío (Priority: P1)
Como usuario con perfil completo publico un artículo o servicio y edito, cierro o retiro
únicamente mis publicaciones.
**Why this priority**: Es el contenido principal del marketplace.
**Independent Test**: Crear, consultar, editar y retirar sin imágenes ni chat.
**Acceptance Scenarios**:
1. **Given** perfil completo, **When** publico datos válidos, **Then** se crea activa con
   mi identidad, fecha de servidor, precio numérico o a convenir y zona elegida.
2. **Given** publicación propia, **When** edito o cierro, **Then** cambia lo solicitado.
3. **Given** publicación ajena, **When** intento modificar o retirar, **Then** se rechaza.
4. **Given** publicación retirada, **When** consulto feed o detalle, **Then** no aparece.
5. **Given** mis publicaciones activas y cerradas, **When** consulto las mías,
   **Then** puedo ver ambas y filtrar estado.
### User Story 2 - Agregar fotografías (Priority: P1)
Como dueño agrego hasta tres imágenes reales y puedo retirar algunas para reemplazarlas.
**Why this priority**: Permite mostrar visualmente artículos y servicios.
**Independent Test**: Subir fotos, verlas por su URL y retirar una.
**Acceptance Scenarios**:
1. **Given** publicación propia activa, **When** envío JPG/PNG/WebP válidos de hasta 2 MiB,
   **Then** se anexan sin superar tres y se muestran con nombre aleatorio.
2. **Given** contenido ajeno disfrazado por extensión/MIME, archivo corrupto, animado o excesivo,
   **When** subo, **Then** se rechaza el lote sin modificar la publicación.
3. **Given** foto con metadatos, **When** queda publicada,
   **Then** no conserva EXIF/GPS.
4. **Given** cargas simultáneas, **When** competirían por superar tres,
   **Then** solo una escritura compatible gana y se limpian los archivos rechazados.
### User Story 3 - Explorar cerca de mi zona (Priority: P1)
Como usuario con perfil completo consulto publicaciones activas, busco texto y filtro
categoría, tipo y distancia aproximada; puedo seguir páginas sin duplicados.
**Why this priority**: Conecta la oferta local sin revelar coordenadas.
**Independent Test**: Con publicaciones preparadas, combinar filtros y recorrer páginas.
**Acceptance Scenarios**:
1. **Given** zonas de usuario/publicación, **When** consulto,
   **Then** veo solo zoneName y distanceBucket, nunca centroides ni zona privada del vendedor.
2. **Given** misma zona, **When** consulto distancia, **Then** siempre muestra <1km.
3. **Given** filtros combinados y páginas pequeñas, **When** recorro todas,
   **Then** no se saltan coincidencias por filtrar distancia después del límite.
4. **Given** títulos con símbolos, **When** busco esos símbolos,
   **Then** la búsqueda los trata literalmente.
5. **Given** cursor inválido o de otro conjunto de filtros, **When** lo uso,
   **Then** se rechaza sin detalles internos.

### Edge Cases
Precio cero/null, límites de texto, ID inválido, perfil incompleto, zona inexistente,
sin imágenes, límite total con imágenes previas, lote parcialmente corrupto, fallo de
persistencia tras recodificar, autorización antes de leer multipart, empate de fecha,
cierre/retiro concurrente con upload y cambio de zona de perfil entre páginas.

## Requirements *(mandatory)*
### Functional Requirements
- **FR-001**: Validar tipo articulo/servicio, siete categorías, título trim 3..80,
  descripción trim 10..1000, precio finito no negativo o null; rechazar claves ajenas.
- **FR-002**: Identidad/fecha son del servidor; perfil completo y zona existente obligatorios.
  Zona de publicación elegible desde catálogo, por defecto la propia al crear.
- **FR-003**: Solo dueño edita/cierra/retira; retiro deja registro interno para futuras
  referencias pero oculta feed/detalle y retira imágenes.
- **FR-004**: Consultar activas y detalle; consulta propia incluye cerradas, con estado filtrable.
- **FR-005**: Hasta tres imágenes totales, 2 MiB cada entrada, JPG/PNG/WebP reales.
- **FR-006**: Verificar firma y decodificación, rechazar corrupción/animación, retirar metadatos;
  servir solo recodificaciones y nunca temporales ni rutas del cliente.
- **FR-007**: Upload solo del dueño con publicación activa; conflictos no exceden el límite;
  fallos limpian archivos creados por esa operación.
- **FR-008**: Retirar imágenes por edición conserva solo URLs ya pertenecientes a esa publicación;
  no aceptar URLs arbitrarias ni trasladar archivos ajenos.
- **FR-009**: Calcular Haversine en servidor entre centroides y devolver solo rango;
  misma zona <1km. No exponer coordenadas ni email/zona privada del vendedor.
- **FR-010**: Filtros combinables categoría, tipo, q y distance; búsqueda literal escapada.
- **FR-011**: Orden descendente por creación con desempate estable y cursor vinculado a
  identidad/zona/filtros; limit 1..50, defecto 20; aplicar distancia antes de paginar.
- **FR-012**: IDs/cuerpos/query/cursor/multipart validados; errores seguros y auth existente.
- **FR-013**: Pruebas de autorización, privacidad, límites, concurrencia y regresión, más smoke local.
### Key Entities *(include if feature involves data)*
Publicación: vendedor, tipo, categoría, textos, precio, URLs de fotos, zona, estado y creación.
Archivos: temporales privados y recodificaciones públicas con nombres del servidor.
Cursor: posición opaca de recorrido, sin datos geográficos.

## Success Criteria *(mandatory)*
### Measurable Outcomes
- **SC-001**: Recorrido crear/subir/consultar/editar/retirar en menos de dos minutos con servidor listo.
- **SC-002**: Todos los intentos probados de modificar recurso ajeno y entradas inválidas se rechazan.
- **SC-003**: Tres fotos como máximo incluso concurrentemente; sin archivos rechazados expuestos.
- **SC-004**: Recorrer un conjunto estable con filtros produce exactamente todas sus coincidencias una vez.
- **SC-005**: Ninguna respuesta de publicaciones incluye coordenadas, kilómetros exactos o datos privados del vendedor.
## Assumptions
Todas las rutas de publicaciones requieren sesión y perfil completo; imágenes publicadas
se pueden leer sin token por URL aleatoria. La zona de una publicación no cambia al cambiar
el perfil. Distancia: <1, 1..3, >3..6, >6 km; misma zona fuerza <1.
Fotos se recodifican a WebP estático, máximo 1600 px y 16 millones de píxeles de entrada.
No hay snapshot de feed ante ediciones concurrentes: cursor conserva orden, no contenido histórico.
No hay chat ni interfaz web. Se documentarán posibles huérfanos por caída abrupta entre disco y DB.

