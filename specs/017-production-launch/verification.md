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

## Continuación autorizada por el propietario
- Solo web pública y APK privado para tres dispositivos; origen final https://marketnear.onrender.com.
- Recepción de confirmación y recuperación comprobada en el buzón autorizado correogenenal@gmail.com, con dos alias de QA. Se verificaron cuentas, perfiles, publicación con WebP, chat bidireccional, rechazo de edición ajena y revocación del token anterior al recuperar la contraseña. Un primer intento de recuperación demasiado próximo al registro activó el cooldown; un intento posterior respetando la espera aprobó.
- Soporte web y Android configurado como enlace a correogenenal@gmail.com; planes de pago conservados como Próximamente.
- `test:snapshot` aprobó contra un replica set local dedicado: BSON/fechas, índices, foto, cifrado, autenticación, rechazo de destino no vacío, corrupción antes de escribir y foto ausente sin archivo parcial.
- Clave pública de cifrado configurada en Render sin desplegar todavía. Clave privada fuera de Render y Git. Acceso SSH pendiente de registrar la clave pública del recolector; no se presume una copia externa realizada.
- APK 0.3.1 compilado en ruta corta C:\mn, con JDK 17, firma dedicada y ARM 32/64 bits. SHA256: 03CDA237534B4BA7C8A083FB7968F0A39FECC0826235ED8203D5960C42ECB18E. Las rutas largas y Java 25 provocaron fallos de herramientas locales; no se modificaron dependencias para resolverlos.
- Despliegue `dep-dcb6k9t9el5s73bm82eg`, commit `868e666`, live. Logs confirmaron «Respaldo cifrado diario completado» el 2026-12-07 08:12:56 UTC. La captura real en Atlas/Render aprobó; su descarga/restauración sigue pendiente de acceso SSH.
- Después del despliegue se comprobaron las mismas IDs, hash SHA256 de la foto y conversación preservados. `check:live` volvió a aprobar 11/11.
- Firma/manifiesto del APK verificados: certificado CN=MarketNear, paquete com.marketnear.android, versionCode 7, minSdk 24, targetSdk 36, ARM32/ARM64, allowBackup=false, usesCleartextTraffic=false; no es debuggable.
- Instalado y abierto en POCO 2312FPCA6G, Android 16, serial benvsg6dqs6dinzh. Se inició sesión, leyó anuncio/foto del otro usuario, envió un mensaje recibido en la UI web y recibió la respuesta de la UI web en el teléfono. `adb reverse --list` estaba vacío: API accesible directamente por HTTPS.
- Galería física: se seleccionó exclusivamente una imagen de QA creada para el ensayo, se guardó desde el editor nativo y se comprobó su WebP por HTTP 200 desde la otra cuenta. La sesión persistió al forzar cierre y volver a abrir. Después se cerró la sesión de QA y se retiraron los archivos de ensayo creados en el teléfono.

## Pendiente para aprobar lanzamiento
- Descargar una copia real de Render y restaurarla en un destino aislado, registrar el recolector y comprobar OneDrive. No se contrató ninguna suscripción de respaldo ni otro recurso de pago.
- Instalar y probar el mismo APK en los otros dos teléfonos. Solo el POCO estuvo disponible en adb durante la instalación; otro dispositivo apareció en el inventario de Orca pero no estaba accesible en adb al comprobarlo.
- Conservar una copia recuperable de la firma Android y de la clave privada de respaldo fuera de esta PC; validar aviso de privacidad y responsable de alertas/reportes antes de abrir datos reales.

Las pruebas web mostraron advertencias de React `act` en el recorrido integrado, sin fallos. No se han realizado pruebas de carga ni se ha establecido una capacidad garantizada. Se conserva una sola instancia porque las cuotas y las colas de chat son locales al proceso.
