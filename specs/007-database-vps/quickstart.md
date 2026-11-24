# Preparar MongoDB para MarketNear

## Local
Con MongoDB iniciado, desde la raíz:

```powershell
npm run build:api
npm run db:prepare
npm run dev
```

`db:prepare` conserva los datos y los índices extra. Crea los índices declarados que falten y añade las zonas iniciales sin cambiar IDs ni centros existentes. Si falla por duplicados o por un índice incompatible, revisa ese conflicto antes de volver a ejecutarlo. No uses `syncIndexes` para corregirlo a ciegas.

## VPS: orden de puesta en marcha

1. Instala MongoDB con almacenamiento persistente. Para API y MongoDB en la misma máquina, escucha solo en loopback y no publiques 27017. Activa autenticación; no uses la cuenta administrativa para la API. Si separas servidores, usa red privada, TLS y reglas de acceso restringidas.
2. Crea una base de producción separada y dos cuentas: una para preparar la base y otra para la API. Limita ambas a esa base. La cuenta de la API necesita leer y escribir datos de aplicación y consultar índices; la de preparación necesita, además, crear colecciones e índices. Una cuenta con rol personalizado permite aplicar esa separación.
3. Configura `NODE_ENV=production`, `MONGODB_URI` con usuario, contraseña codificada y base explícita, secretos OTP/JWT distintos, SMTP y `UPLOAD_ROOT` persistente. Usa un archivo de entorno restringido o el gestor de secretos del servicio. No incluyas valores reales en el código ni en el bundle web.
4. Tras compilar, ejecuta `npm run db:prepare` con la URI de la cuenta de preparación. Revisa los centros de las zonas iniciales antes de poner el feed en servicio. Arranca la API compilada con su propia URI mediante `npm run start --workspace=@marketnear/api`. En producción el arranque comprueba los índices requeridos y no los crea.
5. Coloca la API detrás de un proxy HTTPS. Para la web, sirve el compilado y enruta `/api` y `/uploads` en el mismo origen. Antes de desplegar, agrega el origen HTTPS a la validación de `CORS_ORIGINS` (hoy solo admite los orígenes locales) y ajusta y prueba el tratamiento de IP real con el proxy de confianza (hoy la API no confía en cabeceras de reenvío). La futura app móvil nativa usará la URL HTTPS de la API y la autenticación existente; no se conectará directamente a MongoDB. Mantén una sola instancia de la API mientras el orden del chat y los límites dependan de memoria del proceso.
6. Comprueba `/health` (proceso) y `/ready` (ping a MongoDB, HTTP 503 si falla). Para monitorizar internamente no necesitas publicar estas rutas en Internet.
7. Programa y cifra copias de MongoDB y de archivos de `UPLOAD_ROOT` fuera del VPS. Documenta frecuencia y retención; practica la restauración en otra base y otro directorio. En una sola máquina, detén o congela escrituras durante la copia si necesitas una captura coherente de base y archivos.

No se requiere reiniciar la base existente. Evita reutilizar credenciales, URI o datos del entorno local en el VPS. No se aplicó ningún cambio a un servidor remoto.
