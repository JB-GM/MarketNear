# Respaldos de Render y Atlas

## Estrategia inicial sin recursos nuevos de pago

El proceso de Render crea una copia diaria cifrada de las ocho colecciones y las fotos referenciadas. Lee MongoDB dentro de una transacción de snapshot: todas las colecciones corresponden al mismo punto de la base. Las fotos son archivos inmutables; si una eliminación concurrente impide leer una foto, la copia completa falla y se reintenta después. No se publica un archivo parcial. No requiere detener la API ni instalar Database Tools en Render.

Cada archivo `.mnbackup` usa compresión gzip y AES-256-GCM con una clave aleatoria; esa clave se cifra con RSA-OAEP/SHA-256. Render solo recibe la clave pública `BACKUP_PUBLIC_KEY`, codificada en base64. La clave privada de recuperación queda en `C:\Users\topix\.marketnear\backups\private.pem`, fuera de Git, Render y OneDrive, con acceso restringido al usuario de Windows.

La carpeta `/var/data/marketnear/backups` retiene siete copias completas. Se reservan 256 MiB de espacio libre y se rechazan exportaciones que excedan el límite de esta implementación de 512 MiB de datos/fotos. Esto está dimensionado para el lanzamiento inicial; al crecer, revisar duración de las transacciones, espacio y límites de Atlas antes de ampliar usuarios. Un fallo deja un error seguro en los logs y no actualiza `status.json` como exitoso.

`scripts/collect-backups.ps1` descarga las copias por SSH/SFTP a `C:\Users\topix\OneDrive\MarketNear-Backups`, compara SHA256 con el origen y retiene hasta treinta archivos. Debe ejecutarse cada hora mediante el Programador de tareas, como el usuario actual sin privilegios elevados. Requiere la clave pública registrada en Render y el archivo `known_hosts` verificado contra la documentación oficial de Render. Nunca desactivar la comprobación de la clave del servidor.

Después de registrar la clave pública en Render, ejecutar `scripts/register-backup-collector.ps1`. Primero exige una descarga real exitosa y después registra la tarea `MarketNear-Backups`, cada hora y al iniciar sesión, sin almacenar una contraseña de Windows.

La copia local es externa a Render, pero **solo se actualiza mientras esta PC tiene conexión y la sesión/tarea están disponibles**. OneDrive requiere su cliente iniciado, espacio disponible y sincronización comprobada. Guardar archivos en una carpeta llamada OneDrive no demuestra que ya estén en la nube. Si la PC no estará disponible con regularidad, hace falta conectar un destino externo siempre activo; no se contrató uno de pago.

## Recuperación aislada

Conservar también una copia segura de la clave privada fuera de esta PC: sin ella los archivos cifrados no se pueden recuperar. No colocar la clave junto a las copias en OneDrive. La contraseña de firma Android se protege con DPAPI y tampoco es un respaldo portátil de esa firma.

1. Descargar un `.mnbackup` completo y disponer de la clave privada.
2. Elegir una base vacía `marketnear_restore_...` y una carpeta nueva con ese mismo prefijo. Nunca usar la URI de producción como destino.
3. Definir `RESTORE_MONGODB_URI`, `RESTORE_UPLOAD_ROOT` y `BACKUP_PRIVATE_KEY_FILE` en el entorno protegido de la terminal. No pasar credenciales como argumentos.
4. Ejecutar `node deploy/snapshot.mjs --action restore --snapshot RUTA_AL_ARCHIVO`.
5. Comparar recuentos de todas las colecciones, índices, referencias y bytes de fotos; revisar cuentas, anuncios y conversaciones antes de planificar una sustitución de producción.

La herramienta autentica y valida todo el archivo antes de escribir en el destino. Rechaza bases no vacías, rutas de restauración inválidas, archivos alterados y fotos ausentes. No borra ni sustituye la base activa. Las fotos y documentos se restauran en el destino aislado; las cuentas conservan hashes y versiones de sesión. Una restauración operativa debe planificar la invalidación de sesiones y códigos antiguos.

## Ensayo repetible

`npm run test:snapshot` exige explícitamente `SNAPSHOT_TEST_URI=mongodb://127.0.0.1:27019/?replicaSet=mnqa`. Usa un replica set local dedicado y bases temporales, nunca Atlas. Comprueba BSON, fechas, índices, fotos, cifrado, integridad y rechazo de sobrescritura. El ensayo local no sustituye descargar y restaurar una copia del servicio real.
