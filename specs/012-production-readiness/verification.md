# Evidencia de preparación de hosting — 2026-12-01

## Verificado localmente

- Compilación de shared, API y web aprobada en el repositorio principal, con dependencias instaladas desde el lockfile actualizado.
- 72 pruebas API, 13 web, una de despliegue y seis Android: 92 pruebas aprobadas. Incluyen origen HTTPS, CORS, proxies confiables/no confiables, cuotas por cliente, ID de petición y exclusión de secretos de registros.
- Smoke API compilada aprobado: dos participantes, anuncios/foto, edición, chat/observador PowerShell, reseñas, reportes y persistencia.
- Smoke web/proxy aprobado. El cliente Android por HTTP aprobó registro/acceso, perfil, tres fotos, filtros, anuncio propio, cierre/retirada, conversación/borrado, completar, reseña y reporte.
- Auditoría `npm audit --omit=dev --json`: cero vulnerabilidades en la copia de revisión y en el repositorio principal. Se actualizaron Mongoose/Multer y dependencias transitivas; los overrides están en package.json y el resultado reproducible en package-lock.json. No se migró Expo a otro SDK.
- Copia/restauración real con Database Tools 100.20.1 sobre bases de prueba y fotos efímeras: usuarios, anuncio y bytes de imagen se conservaron. Se rechazó sobrescribir un destino no vacío y se comprobó el rechazo por integridad de un archivo alterado. El usuario MongoDB temporal se eliminó al finalizar.
- Caddy 2.11.9 validó el Caddyfile generado. Su ZIP se verificó mediante el SHA512 oficial; las herramientas de MongoDB mediante SHA256 oficial. No se instalaron servicios en Windows.
- Shell `backup-job.sh`: sintaxis aprobada con bash. No se ejecutó systemd en Windows.
- Paquete de hosting generado: 138 archivos de código/contratos de construcción y operación, sin .env, node_modules, datos ni Git. Incluye manifest de hashes. ZIP `MarketNear-hosting-20261201.zip`, SHA256 `67D5300E9E823844278D1757BB509FA97784A7D67160415DB5CBDE4621AB207E`.
- API y Vite locales reiniciados. `/ready` respondió ready y la web HTTP 200. La configuración SMTP existente y la base de usuarios no se sustituyeron. Cambios anteriores de interfaz/autenticación conservados.
- Copia anterior de los archivos aplicados en `work/production-ready-before` de la carpeta de esta sesión.

## Pendiente antes de publicar

- Confirmar VPS, sistema operativo, dominio/DNS y acceso. Instalar/adaptar los servicios y verificar firewall, TLS público, permisos y persistencia después de reiniciar el servidor.
- Crear credenciales y secretos exclusivos para producción; completar el archivo protegido y ejecutar check:production en el VPS. No copiar secretos locales al paquete.
- Ejecutar el primer backup y restauración en el Linux de destino, habilitar el timer, definir retención, copia cifrada externa y alertas. La prueba local no demuestra que esos mecanismos estén configurados en el VPS.
- Mantener una sola instancia API. Cuotas y cola de chat siguen en memoria por proceso; no usar múltiples réplicas sin estado compartido.
- Compilar y firmar Android de distribución con el origen HTTPS real. El APK interno no es una entrega de producción.

Los avisos de React act en el recorrido web no impidieron aprobar las pruebas. TypeScript en la ruta virtual del sandbox produjo errores de portabilidad de declaraciones; las comprobaciones se repitieron correctamente en la ruta real. La generación nativa de Android se corrigió usando JDK 21 portable, debido a una incompatibilidad de Prefab con advertencias de Java 25.
