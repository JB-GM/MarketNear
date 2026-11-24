# Feature Specification: Zonas y perfil propio

**Feature Branch**: Sin rama nueva; feature activa specs/002-zones-profile.
**Created**: 2026-10-20
**Status**: Implementado y verificado localmente. Ver verification.md.
**Input**: «siguiente»: fase 2 de MarketNear, zonas iniciales y perfil (/me).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Elegir una zona fija (Priority: P1)
Como visitante consulto las zonas disponibles para elegir mi ubicación aproximada.
**Why this priority**: El producto usa zonas elegidas, sin GPS ni direcciones exactas.
**Independent Test**: Consultar catálogo sin sesión y comprobar cuatro opciones sin coordenadas.
**Acceptance Scenarios**:
1. **Given** catálogo preparado, **When** consulto zonas, **Then** veo identificador,
   nombre y municipio de Huauchinango Centro, Necaxa, Tenango de las Flores y Xicotepec Centro.
2. **Given** que se inicializa de nuevo, **When** consulto catálogo, **Then** no aparecen
   duplicados ni cambian los identificadores ni las correcciones manuales de ubicación.
3. **Given** cualquier zona, **When** consulto el catálogo, **Then** no recibo coordenadas.

### User Story 2 - Completar y actualizar mi perfil (Priority: P1)
Como usuario autenticado guardo mi nombre y una zona del catálogo, y después puedo cambiarlos.
**Why this priority**: Prepara la identidad y la ubicación necesarias para publicar y contactar.
**Independent Test**: Entrar con OTP, completar ambos datos, consultar identidad, editar nombre
o zona individualmente y comprobar persistencia al volver a entrar.
**Acceptance Scenarios**:
1. **Given** cuenta nueva, **When** consulto mi perfil, **Then** nombre y zona están sin completar.
2. **Given** cuenta nueva, **When** envío nombre válido y zona existente, **Then** ambos se guardan.
3. **Given** perfil completo, **When** cambio solo nombre o solo zona, **Then** se conserva el otro.
4. **Given** perfil incompleto, **When** intento guardarlo sin ambos datos válidos,
   **Then** se rechaza sin cambios.
5. **Given** sesión válida de A, **When** guardo perfil, **Then** solo A cambia y B permanece igual.
6. **Given** nombre o zona inválidos, **When** guardo, **Then** se rechaza sin cambios parciales.

### Edge Cases
- Nombre con espacios exteriores, acentos, solo espacios, caracteres de control o longitud límite.
- Zona con identificador malformado o válido pero inexistente.
- Intento de modificar email, identidad, verificación o enviar coordenadas/operadores.
- Petición vacía, campos extra, valores null y petición sin sesión.
- Cuenta eliminada después de autenticar: no recrear cuenta al editar.
- Inicialización repetida y simultánea del catálogo; corrección manual del centro.
- Actualizaciones simultáneas de campos diferentes: no perder cambios del otro campo.

## Requirements *(mandatory)*
### Functional Requirements
- **FR-001**: Catálogo público de zonas fijas con identificador, nombre y municipio; sin coordenadas.
- **FR-002**: Preparar cuatro zonas iniciales, con centros aproximados privados y sin duplicados.
- **FR-003**: Repetir preparación conserva identificadores y correcciones manuales.
- **FR-004**: Consultar y editar únicamente el perfil de la identidad autenticada.
- **FR-005**: Nombre normalizado con trim, de 2 a 80 caracteres, sin caracteres de control.
- **FR-006**: La zona guardada debe existir; no aceptar coordenadas enviadas por cliente.
- **FR-007**: Guardar solo campos permitidos; rechazar campos extra, null, objetos y petición vacía.
- **FR-008**: El primer guardado requiere nombre y zona; ediciones posteriores permiten uno
  o ambos. Un error no cambia ninguno; cambios concurrentes de campos distintos se conservan.
- **FR-009**: Registro/login siguen funcionando con perfil vacío; un nuevo login conserva
  el perfil. El requisito de completitud queda preparado para futuras operaciones.
- **FR-010**: Mantener errores seguros y privacidad; comprobar regresiones auth y criterios
  con pruebas y recorrido local. No exponer perfiles de terceros.

### Key Entities *(include if feature involves data)*
- Zona: nombre, municipio y centro privado; elegida desde catálogo cerrado.
- Usuario: cuenta existente con nombre y referencia a zona, inicialmente sin completar.

## Success Criteria *(mandatory)*
### Measurable Outcomes
- **SC-001**: Cuatro zonas disponibles; tres preparaciones sucesivas mantienen cuatro y mismos IDs.
- **SC-002**: Un usuario entra, completa perfil y lo vuelve a consultar en menos de dos minutos
  con el servidor iniciado y código de desarrollo.
- **SC-003**: Todos los casos probados de acceso ajeno, zona inexistente y entrada inválida
  se rechazan sin alterar datos.
- **SC-004**: Ninguna respuesta del catálogo o del perfil incluye centro o coordenadas.
- **SC-005**: Ediciones válidas persisten tras nuevo login y se conservan ante cambios
  simultáneos de campos diferentes.

## Assumptions
- No interfaz web aún. Obligar a completar perfil en pantallas llega en fase 6; bloquear
  publicación/contacto se integrará al implementar esos recursos.
- PATCH permite cambios parciales únicamente si el perfil resultante está completo.
- Necaxa se etiqueta con municipio Juan Galindo, Puebla. Las coordenadas son aproximaciones
  de desarrollo pendientes de verificación por el usuario; no límites administrativos certificados.
- El catálogo no tiene rutas de alta, baja ni edición; solo preparación local.
- No hay migración destructiva ni modificación de cuentas/secretos existentes.
