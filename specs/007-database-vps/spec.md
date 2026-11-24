# 007 — Preparación de MongoDB para VPS y móvil

## Historias y aceptación
- Como operador, preparo una base vacía con un comando repetible. Al ejecutarlo dos veces se conservan usuarios, IDs de zonas y datos existentes.
- Como operador, el proceso de producción se niega a arrancar si falta un índice del esquema. Arrancar nunca crea colecciones ni modifica índices en producción.
- Como operador, puedo comprobar si la API puede consultar MongoDB sin exponer la URI ni otros detalles.
- Como usuario web o móvil, navego las mismas publicaciones paginadas y mantengo los mismos contratos de datos.

## Requisitos
- FR-001: Mantener MongoDB/Mongoose. Separar preparación (crear colecciones e índices, sembrar zonas) de verificación de arranque. Nunca usar operaciones que borren colecciones o índices en ese flujo.
- FR-002: En producción exigir URI explícita con usuario, contraseña y base de aplicación. Mantener los valores locales actuales en desarrollo.
- FR-003: Añadir índices para publicaciones propias y feed filtrado por categoría. Mantener filtros, orden y paginación; no sustituir la búsqueda literal por búsqueda de texto.
- FR-004: Mantener `/health` para vida del proceso y agregar `/ready` para disponibilidad de MongoDB, con un plazo acotado y sin detalles internos.
- FR-005: Documentar preparación, cuentas separadas, aislamiento de red, copias con restauración de prueba y conexión de web/móvil vía API HTTPS. Sin desplegar en esta fase.

## Criterios verificables
- Pruebas con base temporal: producción no prepara una base vacía; preparación repetida conserva datos; índices únicos y TTL existen; índices de feed pueden resolver el orden sin ordenar en memoria; disponibilidad devuelve 200/503 según MongoDB.
- La base de desarrollo existente no necesita reset. No se cambia el contrato de negocio ni se implementa la app móvil.
