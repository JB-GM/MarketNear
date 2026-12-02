# Feature Specification — Mercado social web

**Created** 2026-11-24
**Status** Implementado, pruebas aprobadas, revisión visual pendiente
**Input** Mejorar profesionalmente la web con navegación social y catálogo comercial, acciones rápidas, azul claro y adaptación a pantallas pequeñas.

## User Scenarios & Testing

### US1 — Encontrar una publicación (P1)
Como comprador puedo buscar desde cualquier pantalla, explorar categorías y abrir el producto.

1. Desde mensajes, buscar un término conduce al catálogo con resultados correspondientes.
2. Cambiar categoría, tipo o distancia actualiza los resultados y reinicia la paginación.
3. Alternar cuadrícula y lista muestra los mismos resultados.

### US2 — Publicar y contactar (P1)
Como usuario encuentro el acceso para publicar y puedo contactar al vendedor desde el detalle.

1. Publicar está a un clic desde la navegación.
2. El detalle distingue precio, ubicación, descripción y acción principal.
3. El propietario ve edición y cierre. Retirar requiere confirmación.

### US3 — Navegar en pantalla pequeña (P2)
Como usuario puedo buscar, filtrar, publicar y abrir mensajes con teclado o controles táctiles.

1. A 390 px las tarjetas y campos caben sin desplazamiento horizontal de página.
2. La navegación inferior indica la pantalla activa y deja visibles los controles del formulario.

### Edge Cases

Catálogo vacío, imágenes ausentes, títulos largos, respuesta lenta o fallida, publicación cerrada y perfil incompleto conservan estados explícitos y acciones válidas.

## Requirements

- FR-001 Búsqueda global accesible desde las pantallas autenticadas, con término en el enlace.
- FR-002 Navegación constante hacia catálogo, publicaciones propias, mensajes y perfil.
- FR-003 Categorías y filtros operativos, con restablecimiento y paginación existentes.
- FR-004 Tarjetas con imagen real cuando existe, título, precio, zona y vendedor. Listado alternativo seleccionable.
- FR-005 Jerarquía visual uniforme en acceso, catálogo, detalle, editor, perfil y conversaciones.
- FR-006 Controles con foco visible, nombres accesibles, estados de carga y movimiento reducido.
- FR-007 Azul claro, superficies neutras y microanimaciones. Toda acción visible tiene un destino operativo.

## Success Criteria

- SC-001 Búsqueda, publicación y mensajes alcanzables desde cualquier pantalla autenticada en un clic.
- SC-002 Recorrido buscar → detalle → contactar conserva los flujos existentes.
- SC-003 Compilación y pruebas web aprobadas, incluyendo búsqueda global y cambio de presentación.
- SC-004 Revisión visual documentada en escritorio y pantalla estrecha, o limitación concreta registrada.

## Assumptions

El alcance solicitado es la web. Las referencias visuales guían la distribución del contenido. El catálogo utiliza publicaciones existentes y solo muestra datos reales.
