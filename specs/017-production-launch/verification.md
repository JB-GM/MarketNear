# Verificación del 2026-12-07

## Aprobado
- `npm test`: compilación de shared/API/web, 76 pruebas API, 14 web y 3 de despliegue.
- `npm run test:android`: tipos y 7 pruebas. No equivale a verificación física.
- `npm run test:smoke`: API real y MongoDB local aislado; dos participantes, anuncio/foto, chat/observador, reseñas y reportes.
- `npm audit --omit=dev --json`: cero vulnerabilidades reportadas.
- `npm run test:backup`: respaldo y restauración de MongoDB y fotos locales, rechazo de sobrescritura y corrupción. El primer intento no encontró Database Tools; al añadir al PATH de la sesión la instalación existente 100.20.1, aprobó. No verifica un respaldo del servicio Render.
- `npm run check:live`: 11/11 contra https://marketnear.onrender.com; solo lectura, sin crear cuentas ni enviar correos.
- Postman contra `/ready`: 3/3 aserciones, salida 0, sin publicar eventos.
- Navegador Orca: acceso público a 1289 px y 390 px. La versión anterior superponía el acceso a ajustes y recuperación; la corrección se verificó en la compilación local de producción a 390 px. El acceso a ajustes queda después del formulario, sin superposición.
- Servicio previo: despliegue `dep-dcb6088jo6nc73di6ep0`, commit `3b9d69e`, live. Arranque confirmó disco, MongoDB/índices y autenticación SMTP sin enviar correo.
- Publicación de esta corrección: commit `d2bb4b4`, despliegue `dep-dcb65467bikc73ckslig`, live. `check:live` repitió 11/11 después del despliegue; captura pública a 390 px confirma controles sin superposición.

## Pendiente para aprobar lanzamiento
- Alcance web/Android y dominio final, confirmados por el propietario.
- Recepción real del correo de confirmación y recuperación; requiere un destinatario autorizado. SMTP autenticado no acredita recepción.
- Dos cuentas en el servidor público: perfil, publicación con fotos, chat, permisos y revocación de sesiones; persistencia después de un despliegue.
- Destino, retención, cifrado y responsable de respaldos; copia de base y fotos y restauración aislada verificadas. No se activó ninguna suscripción de respaldo ni otro recurso facturable.
- Firma de Android de producción conservada de forma segura y prueba en teléfono fuera de USB, si forma parte del lanzamiento.
- Canal real de soporte, aviso de privacidad validado por el propietario y responsable de alertas y reportes.

Las pruebas web mostraron advertencias de React `act` en el recorrido integrado, sin fallos. No se han realizado pruebas de carga ni se ha establecido una capacidad garantizada. Se conserva una sola instancia porque las cuotas y las colas de chat son locales al proceso.
