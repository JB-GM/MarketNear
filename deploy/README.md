# Preparación de producción

Este directorio contiene configuración HTTPS, servicio systemd, comprobación previa, empaquetado y respaldo/restauración para un VPS Linux con una API. Ver [operación y publicación](OPERATIONS.md). Adaptar rutas, usuario, dominio y Node al VPS confirmado. No hay despliegue público verificado.

1. Crear un archivo de entorno protegido fuera del código publicado (permisos 600 en Linux); completar deploy/.env.example sin compartir secretos. Usar secretos nuevos para producción.
2. PUBLIC_ORIGIN y CORS_ORIGINS deben contener orígenes HTTPS sin rutas. Si CORS_ORIGINS se omite, solo se permite PUBLIC_ORIGIN. No usar localhost en producción.
3. Mantener MongoDB privado y autenticado con un usuario limitado a la base de la aplicación. Ejecutar db:prepare con las credenciales apropiadas antes del primer arranque. El arranque de producción verifica índices y no los crea.
4. Crear UPLOAD_ROOT en un volumen/directorio persistente con permisos para el usuario del servicio. No almacenar fotos en una capa temporal del contenedor.
5. Configurar un proxy HTTPS que sobrescriba X-Forwarded-For. TRUST_PROXY admite `none`, `loopback` o direcciones/subredes explícitas separadas por coma. Con API en loopback detrás de un proxy local, usar `loopback`; con contenedores, confiar solo en la IP privada del proxy. Nunca exponer directamente la API ni MongoDB.
6. Compilar con npm ci y npm run build. Desde la raíz ejecutar `node apps/api/dist/scripts/check-production.js --env /ruta/protegida/marketnear.env --offline` para comprobar configuración. Sin --offline también verifica almacenamiento, índices y autenticación SMTP; no envía correos ni modifica cuentas.
7. Las peticiones de producción registran identificador, método, plantilla de ruta, estado y duración. No se registran cuerpos, consultas, cabeceras, IP, correos o tokens.

La plantilla por sí sola no instala un servicio ni configura TLS. Las pruebas finales deben incluir: HTTPS público, registro y recuperación reales, publicación/foto persistente tras reinicio, chat entre dos cuentas, copia de base/fotos y restauración en un entorno separado. El APK de pruebas USB no es un APK de producción: hace falta compilar con el origen HTTPS final y una firma de distribución.

La API actual debe ejecutarse como una sola instancia: cuotas y serialización del chat son locales al proceso. No activar cluster, varias réplicas ni balanceo sin implementar estado compartido y sus pruebas.
