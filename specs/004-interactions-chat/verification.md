# Verificación: fase 4

Fecha: 2026-10-20. Estado: implementada y verificada localmente.

## Evidencia ejecutada

- `npm test`: compilación y comprobación estricta de tipos; 48 pruebas aprobadas, cero fallos (23794.7822 ms). Base anterior: 34; añadidas: 14.
- Pruebas iniciales de contacto fallaron con 404 antes de implementar las rutas.
- `npm run test:smoke`: servidor compilado y HTTP real; aprobado en 6140 ms. Dos cuentas, inicio de interacción, envío, polling, retiro, completar y persistencia tras retirar publicación.
- El smoke ejecutó el observador PowerShell real: recibió el mensaje y después el marcador de eliminación en la siguiente consulta de 4 segundos. Proceso cerrado al terminar.
- Sintaxis PowerShell del observador comprobada con Parser::ParseFile, sin errores.
- Bases y almacenamiento efímeros separados de los datos locales; sin correo real ni credenciales mostradas.
- Sin dependencias nuevas. Checklist documental: 5/5; tareas completadas: 15/15.

## Trazabilidad

- FR-001..003: diez contactos concurrentes producen una sola interacción; listado privado paginado, perfiles requeridos y rechazo de contacto propio o publicación no disponible. Cierre que gana la aceptación impide crear interacción.
- FR-004/006/010: participantes y autor comprobados; terceros reciben 404, texto vacío/excesivo/controles rechazado, campos privados ausentes. Borrado idempotente conserva marcador con texto null, también en base.
- FR-005/011: reloj congelado, diez envíos concurrentes, páginas pequeñas, borrado de mensaje antiguo, escritura retrasada, fallo de inserción y reinicio. Cursor no avanza con página vacía; epoch distinto solicita sincronización completa.
- FR-007/008: completar solo vendedor, fecha estable al repetir; chat e interacción sobreviven a completar, retirar publicación, perfil posteriormente incompleto y eliminación de todos los textos.
- FR-009: límites por usuario/IP, rechazo de cuerpos/consultas inválidos, Retry-After y recuperación al vencer ventana; cabecera reenviada no evita límite IP.
- FR-012: pruebas anteriores más regresión completa de fases 1–3 y recorrido HTTP con observador.

## Límites operativos

La garantía de orden del polling requiere un solo proceso escritor de API por base. La cola por conversación espera confirmación de escritura y asigna un timestamp mayor que el máximo persistido; no soporta escritores externos ni varias instancias simultáneas. Epoch permite resincronizar al reiniciar.

Aceptar un contacto incrementa condicionalmente la versión interna de la publicación antes del upsert único. No hay transacción entre colecciones: una caída entre ambos pasos puede incrementar esa versión sin crear interacción. Reintentar es seguro y no duplica contactos.

Límites de chat en memoria; reiniciar API reinicia sus ventanas. No hay WebSocket, adjuntos de chat, interfaz web, reseñas ni reportes en esta fase. Completar una interacción no cierra la publicación ni impide seguir conversando. Sin rama o commit creados en esta carpeta.
