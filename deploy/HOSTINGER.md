# Entrega inicial en Hostinger

Propuesta: un VPS KVM 2 (2 vCPU, 8 GB RAM, 100 GB NVMe), Ubuntu 24.04 LTS limpio, Node 24, MongoDB 9 privado y Caddy. Es una estimación inicial de capacidad, no una garantía de concurrencia. Elegir una ubicación cercana a los usuarios de México y comprobar la latencia antes de comprar. Revisar precio total, impuestos y renovación en la cuenta de Hostinger.

La web compilada y la API comparten un dominio HTTPS: `https://TU_DOMINIO`. Android utilizará ese mismo origen; `/api` y `/uploads` pasan a la API en loopback. No se necesita ejecutar Vite ni mantener encendida la computadora de desarrollo.

El VPS requiere mantenimiento del sistema, actualizaciones, vigilancia de disco y alertas. Inicialmente usar una sola instancia de la API: las cuotas y la serialización del chat son locales al proceso. Las fotos se guardan en `/var/lib/marketnear/uploads`; MongoDB no se expone a Internet. Para ampliar capacidad se debe medir primero CPU, memoria, disco y tiempos de respuesta.

## Antes de transferir

1. Confirmar dominio, IP pública, acceso SSH por clave y sistema operativo. No enviar contraseñas por chat. No reinstalar un VPS que ya tenga datos.
2. Generar un paquete nuevo con `npm run release:prepare -- --out RUTA_NUEVA` después de las comprobaciones de desarrollo.
3. Ejecutar `node deploy/verify-release.mjs --dir RUTA_NUEVA`. Transferir el ZIP y comparar su SHA256 por un canal confiable. El manifiesto detecta cambios accidentales; no sustituye autenticidad ni firma digital.

## En el VPS

Seguir [OPERATIONS.md](OPERATIONS.md), incluyendo usuario de servicio, permisos, MongoDB autenticado, Caddy, systemd y timer de respaldo. Instalar dependencias desde el lockfile en Linux. Antes de instalar o compilar, desde el paquete extraído ejecutar `node deploy/verify-release.mjs` sin argumentos.

Completar `/etc/marketnear/marketnear.env` fuera del release, modo 600: dominio real, URI autenticada, secretos nuevos y SMTP. El correo configurado para el proyecto es `correogenenal@gmail.com`; el secreto SMTP se introduce de forma privada. Comprobar envío real de confirmación y recuperación; verificar autenticación SMTP por sí sola no demuestra entrega.

Mantener firewall del VPS y proveedor con SSH autorizado y puertos 80/443. No abrir 3000 ni 27017. La API se inicia con systemd, no con `npm run dev`; Caddy sirve `apps/web/dist`, no `npm run dev:web`.

## Condiciones para abrir al público

- `check-production` completo aprobado con el usuario del servicio en el servidor; HTTPS válido desde una red externa y `/ready` correcto.
- Registro con código recibido en otra cuenta, acceso y recuperación; comprobar que las sesiones anteriores quedan invalidadas al cambiar contraseña.
- Dos cuentas reales de prueba: perfil/zona, anuncio con foto, búsqueda, contacto, chat y cierre. Comprobar persistencia de base/fotos después de reiniciar.
- Primer respaldo de base/fotos aprobado y restaurado en un destino aislado; habilitar timer. Definir retención, copia cifrada fuera del VPS y destinatario de alertas. El respaldo semanal del proveedor complementa este mecanismo.
- Probar reversión al release anterior sin borrar datos. Revisar registros y espacio libre.
- Para Android, generar un APK con `EXPO_PUBLIC_API_URL=https://TU_DOMINIO`, modo de pruebas desactivado y firma de distribución propia. Probar desde datos móviles, sin túnel USB. El APK de pruebas actual no es distribuible como producción.

No se considera publicado hasta comprobar estas condiciones en el VPS. El paquete fuente preparado no contiene el dominio ni los secretos definitivos.

## Fuentes de la propuesta

- Hostinger VPS y recursos del KVM 2: https://www.hostinger.com/vps-hosting
- Sistemas disponibles: https://www.hostinger.com/support/1583571-what-are-the-available-operating-systems-for-vps-at-hostinger/
- Instalación oficial MongoDB en Ubuntu: https://www.mongodb.com/docs/manual/administration/install-community-linux/?linux-distro=ubuntu&linux-method=pkg
