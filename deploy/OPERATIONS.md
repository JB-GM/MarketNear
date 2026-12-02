# Publicación en un VPS Linux con systemd

Destino inicial: una sola instancia API, Node 24, MongoDB 9 privado y Caddy como entrada HTTPS. No se instaló ni configuró ningún VPS desde esta sesión. Confirmar sistema operativo, recursos, dominio y acceso antes de ejecutar estos pasos.

## Preparar el servidor

- Instalar Node 24 y MongoDB 9 desde fuentes oficiales, Caddy y MongoDB Database Tools (`mongodump`, `mongorestore`). Abrir únicamente SSH y 80/443 en el firewall; nunca 3000 ni 27017. Confirmar también las reglas del proveedor.
- Crear el usuario de servicio `marketnear` sin login. Crear `/opt/marketnear/releases`, `/etc/marketnear`, `/var/lib/marketnear/uploads` y `/var/backups/marketnear`. Las fotos deben ser escribibles por `marketnear`; el código de cada release no. Los respaldos solo deben ser accesibles al administrador.
- Crear un usuario MongoDB limitado a la base de la aplicación, con contraseña nueva y URI autenticada. No usar el administrador de MongoDB como usuario de la API.
- Crear `/etc/marketnear/marketnear.env` a partir de `.env.example`, propiedad de `marketnear`, modo 600; directorio privado. Usar PUBLIC_ORIGIN del dominio real, HOST=127.0.0.1, TRUST_PROXY=loopback y UPLOAD_ROOT=/var/lib/marketnear/uploads. Generar OTP_SECRET y JWT_SECRET separados con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Configurar SMTP localmente; no reutilizar secretos de desarrollo.

## Publicar una versión

1. En el repositorio verificado: `npm test`, `npm run test:android` y recorridos smoke.
2. Generar un directorio nuevo con `npm run release:prepare -- --out RUTA_NUEVA`. Verificar el paquete con `node deploy/verify-release.mjs --dir RUTA_NUEVA`. Transferirlo al VPS mediante SSH/SFTP, sin agregar .env, node_modules, fotos ni respaldos. Comparar el SHA256 del ZIP por un canal confiable.
3. Extraer/copiar a `/opt/marketnear/releases/FECHA_VERSION`. En Linux, antes de instalar dependencias y desde esa carpeta ejecutar `node deploy/verify-release.mjs`; luego `npm ci --workspace=@marketnear/shared --workspace=@marketnear/api --workspace=@marketnear/web --include-workspace-root`, luego `npm run build`. No copiar dependencias instaladas en Windows.
4. Para una base nueva, ejecutar `node deploy/run-with-env.mjs /etc/marketnear/marketnear.env prepare-db`. Si hay datos existentes, respaldar antes y revisar índices sin borrar información. Para cambios incompatibles se requiere un plan de migración específico.
5. Ejecutar como usuario `marketnear`: `node apps/api/dist/scripts/check-production.js --env /etc/marketnear/marketnear.env`. Deben aprobar almacenamiento, índices y SMTP. La comprobación no envía correos.
6. Detener la API anterior; establecer `/opt/marketnear/current` como enlace al release nuevo y conservar el anterior. Instalar `marketnear.service` en `/etc/systemd/system/`, comprobar `/usr/bin/node`, ejecutar `systemctl daemon-reload` y `systemctl enable --now marketnear`.
7. Apuntar DNS al VPS. Generar Caddyfile con `node deploy/render-caddy.mjs TU_DOMINIO`, instalarlo en la configuración de Caddy y ejecutar `caddy validate --config /etc/caddy/Caddyfile` antes de recargar. Caddy obtiene/renueva TLS cuando dominio y puertos son accesibles.
8. Verificar `https://TU_DOMINIO/ready`, login y recuperación reales, foto accesible después de reiniciar, conversación entre dos cuentas y CORS. Probar también un acceso desde fuera de la red del VPS.

Reversión: detener API, restablecer el enlace `current` al release anterior y reiniciar. Una reversión de código no revierte cambios de datos. No borrar releases, imágenes, índices ni bases de datos para resolver un fallo de arranque. Revisar `journalctl -u marketnear` y el identificador de petición.

## Respaldo consistente y restauración

`backup-job.sh` detiene temporalmente la API para mantener base y fotos consistentes y la reinicia mediante un trap incluso si falla el respaldo. Instalar su service/timer y comprobar manualmente la primera ejecución antes de habilitar el timer. Configurar espacio libre, alertas por fallo y retención de acuerdo con la capacidad del VPS. No se borran respaldos automáticamente.

El respaldo contiene base MongoDB, fotos publicadas y hashes SHA-256; no incluye .env. Guardar por separado los secretos de operación en un almacén seguro. Copiar respaldos cifrados fuera del VPS siguiendo una política definida por el responsable. Una copia únicamente en el mismo disco no protege frente a pérdida del servidor.

La restauración automatizada se limita deliberadamente a un destino aislado, vacío: nombre de base terminado en `_restore_ALGO` y UPLOAD_ROOT cuyo último directorio sea `marketnear_restore_ALGO`. Preparar otro archivo de entorno y un usuario con permisos sobre esa base. Mantener detenida la API de ese entorno. Ejecutar:

`node deploy/backup.mjs --action restore --env /ruta/restore.env --snapshot /var/backups/marketnear/RESPALDO`

El script verifica hashes, rechaza rutas de foto inválidas/enlaces y bases de destino no vacías. Nunca usar los secretos o el directorio de fotos de producción para una prueba. Una restauración fallida puede dejar datos parciales en ese destino aislado: investigar antes de limpiar o repetir. Verificar usuarios, anuncios, fotos, chat e índices en el entorno restaurado. Solo después puede marcarse el respaldo como recuperable.

## Android de producción

El APK interno usa API local por USB y un paquete de pruebas. Para distribución se requiere compilar el origen HTTPS final con MARKETNEAR_ANDROID_TEST desactivado, una firma de distribución propia y respaldo seguro de la clave. No publicar el APK firmado con la clave de desarrollo. Ejecutar los flujos completos en teléfono contra el VPS antes de liberar la versión.
