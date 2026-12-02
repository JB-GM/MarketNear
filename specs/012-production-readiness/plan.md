# Plan priorizado

1. Eliminar bloqueos de entorno de producción y probar CORS/proxy sin cambiar los valores seguros de desarrollo.
2. Añadir trazabilidad sin datos sensibles, límites de tiempo HTTP y verificación previa reproducible.
3. Preparar despliegue con HTTPS, MongoDB privado/autenticado y almacenamiento persistente, tras confirmar el destino.
4. Añadir y verificar respaldo/restauración y procedimiento de actualización/reversión.
5. Ejecutar comprobaciones locales; validar el despliegue real cuando exista VPS/dominio/acceso.

Referencias primarias: https://expressjs.com/guide/behind-proxies/ , https://caddyserver.com/docs/caddyfile/directives/reverse_proxy y https://docs.docker.com/compose/how-tos/use-secrets/ . Solo se confía en direcciones de proxies explícitas, nunca en un número arbitrario de saltos o trust proxy=true.
