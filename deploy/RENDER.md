# MarketNear — Publicación inicial en Render

Esta es la ruta de despliegue elegida. La interfaz 0.3.0 de web y Android fue revisada y aprobada por el usuario. Los planes continúan como Próximamente, sin cobros. El servicio está publicado en https://marketnear.onrender.com; la preparación del lanzamiento se registra en `specs/017-production-launch`.

## Arquitectura de esta entrega

Estado comprobado el 2026-12-07: Render Starter con un disco de 10 GB, una instancia en Oregón y Atlas Free en un proyecto separado MarketNear. Base `marketnear`, usuario limitado a lectura/escritura de esa base y ese clúster. Atlas permite los rangos de salida del servicio, sin acceso global. El pre-deploy, autenticación SMTP, almacenamiento y `/ready` aprobaron. No se han contratado recursos adicionales de pago. La base gratuita todavía necesita una estrategia de respaldo externo y restauración ensayada antes del lanzamiento.

Comprobación pública de solo lectura: `npm run check:live` (o `npm run check:live -- --origin https://DOMINIO_REAL`). Verifica HTTPS, readiness, recursos, cabeceras, CORS, autorización y archivos privados; no sustituye pruebas de correo, cuentas, fotos, chat ni respaldo. Para Postman: `postman request https://marketnear.onrender.com/ready --script-post-request @deploy/postman-ready.js --no-report-events --timeout 15000`.

Un servicio **Web Service de pago** sirve la web compilada, `/api`, `/uploads`, `/health` y `/ready` bajo una sola URL HTTPS. MongoDB se conecta a Atlas con autenticación. El disco de 10 GB se monta en `/var/data/marketnear` y las fotos se guardan en su subdirectorio `uploads`. Inicialmente solo una instancia: cuotas y serialización del chat siguen siendo locales al proceso.

`render.yaml` está en la raíz y declara Node 24, instalación desde lockfile, compilación, preparación idempotente de índices, arranque y health check. El plan Starter de la plantilla es un punto de partida para pruebas controladas; revisar memoria, CPU y capacidad antes de ampliar usuarios. La plantilla crea recursos facturables únicamente cuando se confirma su creación en Render. No usar el plan Free: no admite el disco persistente y bloquea SMTP. El disco impide despliegues sin interrupción; programar una breve ventana al actualizar.

La configuración VPS/Caddy/systemd anterior sigue disponible como alternativa; **no se instala ni se usa en este despliegue Render**.

## Datos que se necesitan

1. Cuenta Render, repositorio Git conectado y permisos para crear el servicio. El ZIP de entrega se extrae como raíz de un repositorio nuevo o se publica el proyecto revisado sin `.env`, datos, dependencias, APK ni claves. No subir el directorio `work` de Codex.
2. Atlas: base de producción separada, usuario limitado a esa base y URI `mongodb+srv://.../marketnear_prod?...`. Permitir en Atlas los rangos de salida indicados en **Connect → Outbound** del servicio de Render. No reutilizar la base de pruebas ni abrir acceso global por comodidad. Revisar que la región de Atlas sea cercana a la de Render.
3. Dos secretos nuevos e independientes: `OTP_SECRET` y `JWT_SECRET`, cada uno con al menos 64 caracteres hexadecimales aleatorios. Generarlos de forma privada en una terminal propia, por ejemplo `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` dos veces. No usar `generateValue` de Render directamente: genera base64 y esta aplicación exige hexadecimal. No enviar secretos por chat ni guardarlos en Git.
4. `SMTP_PASS`: contraseña de aplicación de Google introducida solo en Environment de Render. Remitente configurado `SMTP_USER=correogenenal@gmail.com`. No copiar automáticamente secretos locales. Un servicio de pago es necesario para Gmail SMTP.

## Crear el servicio

1. Verificar el paquete antes de instalar dependencias: `node deploy/verify-release.mjs`. Comparar el SHA256 del ZIP por un canal confiable; el manifiesto no sustituye una firma digital.
2. Conectar el repositorio a **New → Blueprint**, seleccionar `render.yaml` y revisar plan, disco y coste antes de confirmar. No hace falta un Static Site separado.
3. Completar las variables protegidas solicitadas: `MONGODB_URI`, `OTP_SECRET`, `JWT_SECRET`, `SMTP_PASS`. `NODE_ENV=production`, `NODE_VERSION` y `SMTP_USER` ya están declarados.
4. Usar inicialmente el dominio HTTPS asignado por Render. El arranque obtiene `PUBLIC_ORIGIN` de `RENDER_EXTERNAL_URL`; no hace falta conocerlo antes de crear el servicio. Para usar un dominio propio, configurarlo en Render y definir `PUBLIC_ORIGIN=https://DOMINIO_REAL`, sin barra final ni rutas. Si se necesitan varios orígenes web, configurar explícitamente `CORS_ORIGINS` con esos orígenes HTTPS.
5. La compilación instala solo workspaces de hosting. El pre-deploy prepara los índices y zonas sin acceder al disco, porque Render no monta el disco en esa fase. El arranque exige el directorio montado, verifica web compilada, almacenamiento, índices y SMTP, y luego inicia el servidor en `0.0.0.0:$PORT`.
6. El modo `TRUST_PROXY=render` confía en un salto próximo y se habilita solo con el entorno Render de producción. No añadir proxies de longitud variable ni permitir accesos directos al proceso. Comprobar cuotas por cliente en la prueba pública; la simulación local no demuestra cómo entrega Render sus cabeceras.
7. Los despliegues automáticos están desactivados inicialmente. Publicar manualmente después de las pruebas de cada cambio. Conservar el release anterior para reversión; una reversión de código no revierte datos ni credenciales.

Comandos equivalentes si se crea el Web Service manualmente:

```text
Build: npm ci --workspace=@marketnear/shared --workspace=@marketnear/api --workspace=@marketnear/web --include-workspace-root --include=dev && npm run build
Pre-deploy: node deploy/render/render-predeploy.mjs
Start: node deploy/render/render-start.mjs
Health check: /ready
Disk mount: /var/data/marketnear
```

## Aprobación antes de abrir al público

- URL HTTPS con certificado válido desde otra red; `/ready` responde ready y la web carga recursos sin errores.
- Confirmación y recuperación recibidas en otra cuenta real; acceso y revocación de sesiones después de restablecer contraseña.
- Dos usuarios de prueba completan perfil, anuncio con fotos, búsqueda y conversación. Repetir desde Android con datos móviles, sin USB.
- Reiniciar/republicar el servicio y comprobar que base, fotos y enlaces siguen disponibles. Comprobar que el volumen no está cerca de su límite y revisar consumo de memoria al subir fotos.
- Probar que las cuotas distinguen clientes y que un encabezado X-Forwarded-For prefijado por el solicitante no permite eludirlas. No activar varias instancias.
- Definir responsable y canal de alertas por caída, fallos SMTP y espacio. Configurar un monitor externo sobre `/ready` y revisar los registros de Render. La aplicación evita registrar cuerpos, tokens y correos.
- Configurar y probar respaldos y restauración antes de aceptar datos reales; ver sección siguiente.

## Respaldo y restauración en Render

Para este lanzamiento se añadió un respaldo cifrado diario compatible con Atlas Free y el disco actual, sin contratar servicios nuevos: ver [BACKUPS.md](BACKUPS.md). Se activa con `BACKUP_PUBLIC_KEY`; solo la clave pública queda en Render. El recolector externo usa SSH y conserva las copias en esta PC. Su estado y la sincronización de OneDrive deben verificarse por separado. El procedimiento offline de los párrafos siguientes se conserva como alternativa histórica, no es el programador activo de Render.

El timer systemd y `backup-job.sh` de la alternativa VPS **no funcionan como automatización de Render**. No se declara un cron que prometa respaldar un disco que no puede montar.

Activar la política de copias de Atlas disponible en el plan contratado y conservar snapshots del disco de Render. Base y fotos deben recuperarse de un punto compatible: dos snapshots independientes no prueban consistencia. Antes de abrir al público, definir una ventana de mantenimiento sin escrituras y ensayar una copia conjunta y restauración en un entorno aislado. El script `deploy/backup.mjs` exige API detenida, Database Tools instaladas y un archivo de entorno protegido; no ejecutar una copia en caliente ignorando esa comprobación. La forma de obtener esa ventana y herramientas se confirma en el servicio real antes de aprobar los respaldos.

Definir retención, copia cifrada fuera del proveedor y alertas ante fallos. Revisar usuarios, publicaciones, chat y bytes de fotos en el destino restaurado; no restaurar sobre la base activa. El disco y Atlas preservan datos entre despliegues, pero eso no sustituye respaldo recuperable.

## Android

El APK de pruebas 0.3.0 ya se instala directamente en Android ARM de 32/64 bits. Tras publicar, configurar la URL del servicio en **Ajustes → Servidor de pruebas**, sin `/api`. Para una entrega estable, compilar con ese origen HTTPS, `MARKETNEAR_ANDROID_TEST` desactivado y una clave de firma propia conservada de forma segura. No se integra Google Play ni se activan pagos en esta etapa.

## Referencias

- https://render.com/docs/blueprint-spec
- https://render.com/docs/web-services
- https://render.com/docs/disks
- https://render.com/docs/free
- https://expressjs.com/guide/behind-proxies/

## Si falla el pre-deploy

La compilación correcta no demuestra que Atlas o las variables de producción estén configurados. El pre-deploy informa primero `Configuración de preparación aprobada`, después `Conexión a MongoDB aprobada` y finalmente la preparación de índices/catálogo. Un fallo muestra la etapa y una explicación segura, sin URI, usuarios, contraseñas, documentos ni mensajes internos del driver.

- **Configuración inválida**: revisar únicamente las variables nombradas en Render → Environment. `MONGODB_URI` debe incluir usuario de base de datos, contraseña codificada y nombre explícito de base, como `marketnear_prod`. `OTP_SECRET` y `JWT_SECRET` deben ser distintos, hexadecimales de al menos 64 caracteres; la contraseña SMTP es una contraseña de aplicación de Google.
- **No se pudo establecer conexión**: comprobar que el clúster esté activo, el hostname/DNS y todos los rangos de salida del servicio Render en la lista de acceso de Atlas. Agregar únicamente la IP de la computadora de desarrollo no autoriza al servidor de Render.
- **Autenticación rechazada**: usar un usuario de base de datos de Atlas, distinto de la cuenta de acceso a la web de Atlas. Revisar contraseña y authSource. Los caracteres reservados de la contraseña deben estar codificados para una URI.
- **Permisos insuficientes**: revisar el rol de lectura/escritura y creación de colecciones/índices en la base de aplicación.
- **Duplicados o índices incompatibles**: revisar la base existente y planificar la corrección. No borrar datos, colecciones o índices para saltar el error.

Después de corregir las variables, usar **Manual Deploy → Deploy latest commit** para tomar también la mejora de diagnóstico. Los despliegues automáticos están desactivados en la plantilla. Si falla otra vez, compartir solo el mensaje seguro y la etapa; nunca valores de Environment ni cadenas de conexión.

Referencias: https://www.mongodb.com/docs/atlas/troubleshoot-connection/ y https://render.com/docs/outbound-ip-addresses
