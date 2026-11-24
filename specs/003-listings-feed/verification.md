# Verificación: fase 3 — publicaciones, imágenes y feed
Fecha: 2026-10-20. Cambios directos sobre la carpeta de trabajo actual.

## Consistencia y preparación
Constitución sin excepciones; 13 requisitos funcionales y cinco criterios de éxito
cubiertos por 18 tareas. Checklist 5/5; sin aclaraciones ni hooks de extensión.
Feature activa specs/003-listings-feed. Sin rama, commit ni despliegue.
Baseline: 22/22 pruebas de fases previas aprobado antes de implementar.
Nuevas pruebas CRUD/feed fallaron primero por rutas ausentes (404); luego pasaron.
Dependencias instaladas: multer2.4, sharp0.35, file-type22 y tipos multer; lockfile actualizado.

## Evidencia final
- npm test: build shared/API y tipos estrictos de código/tests aprobados; 34/34 casos.
- Duración última suite: 14737 ms aproximadamente.
- npm run test:smoke: servidor compilado en proceso separado, HTTP real; aprobado en 1554 ms.
- Smoke recorre OTP/perfil/zonas, crea publicación, sube PNG, lee WebP, filtra feed,
  edita precio a cero, retira publicación y comprueba detalle/imagen404.
- npm audit --omit=dev: cero vulnerabilidades reportadas.
- Tests y smoke: bases efímeras y directorios temporales exclusivos. Ninguna publicación
  de prueba en la base real ni imágenes en var del usuario.
- Prerequisitos oficiales Spec Kit reconocen plan, tareas, contratos y diseño.

## Cobertura por requisito
FR-001/002: schemas compartidos y contexto de perfil/zona; precio cero/null,
IDs en mayúsculas, título/descripción inválidos, zona inexistente y claves ajenas.
FR-003: dueño exclusivo, CAS, cierre y retiro lógico; tercero403, retirado404.
FR-004: feed activo y mine con cerradas; detalle cerrado disponible.
FR-005: tres entradas JPEG/PNG/WebP; máximo3; exactamente2MiB permitido y2MiB+1 rechazado.
FR-006: firma real y decode completo, SVG/GIF disfrazados, PNG truncado y WebP animado
rechazados; EXIF/XMP/ICC ausentes, salida<=1600px y límite16Mpx probado.
FR-007: permisos antes de ingestión; dos cargas concurrentes de dos fotos dejan solo
un lote y dos archivos. Fallo DB limpia outputs; fallo posterior a commit conserva
imágenes que ya están referenciadas.
FR-008: PATCH solo subconjunto existente; retirada elimina archivos; DELETE conserva
registro interno y vacía imágenes.
FR-009: Haversine y límites exactos 1/3/6km, misma zona forzada; serializers sin
coordenadas, zoneId, email ni datos privados del vendedor.
FR-010/011: categoría/tipo/q/distancia combinados, símbolos tratados literalmente,
zonas admitidas antes de paginar, empate createdAt resuelto con _id, siete coincidencias
en páginas de dos sin pérdida/duplicados; cursor alterado/otro usuario/filtro/zona400.
FR-012/013: cuerpos/query/IDs/cursor validados, errores seguros, auth vigente y regresiones.

## Resultados SC
SC-001: recorrido completo 1554ms, menos de dos minutos.
SC-002: todos los intentos probados de modificación ajena/entrada inválida rechazados.
SC-003: máximo3 y limpieza de rechazos comprobados, incluidas cargas concurrentes.
SC-004: conjunto estable filtrado recorrido exactamente una vez.
SC-005: contratos estrictos y pruebas confirman ausencia de coordenadas y datos privados.

## Hallazgo Windows resuelto
Sharp sobre un archivo JPEG podía mantenerlo abierto mediante libvips y causar EBUSY.
Ahora multer sigue escribiendo a disco, pero se lee y procesa un original acotado por vez
como buffer; temporales con limpieza en finally y reintentos de Windows. Suite final
sin avisos de limpieza. No se guardan originales ni metadata en el directorio público.

## Límites explícitos
Sin transacción Mongo+filesystem: una caída abrupta o un fallo persistente de disco puede
dejar archivos huérfanos; limpieza compensatoria comprobada en errores normales.
No hay barrido automático tras crash en esta fase. Imágenes públicas por URL aleatoria;
no se puede retirar una copia ya descargada por un cliente.
Dos ingestas activas por proceso; la tercera recibe503 si ambas siguen procesándose.
Feed requiere sesión/perfil. Paginación ordenada, sin snapshot ante cambios concurrentes.
Regex literal de subcadena no aprovecha índice de texto; escala de MVP local.
Centroides aproximados pendientes de revisión; no son distancias GPS del usuario.
Gmail real sigue pendiente como fase1. Sin frontend, chat, reseñas ni fases siguientes.

