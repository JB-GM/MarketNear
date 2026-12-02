# Entrega para hosting verificada — 2026-12-01

Resultado: paquete fuente listo para transferir y configurar en un VPS Linux. No se ha desplegado ni comprado infraestructura.

## Comprobaciones de esta revisión

- Proyecto principal: compilación shared/API/web aprobada; 72 pruebas API, 13 web, seis Android y dos de despliegue aprobadas (93 en total). La segunda prueba de despliegue se ejecutó después de incorporarla, junto con la existente.
- Auditoría `npm audit --omit=dev`: cero vulnerabilidades reportadas en esta ejecución. Es una comprobación de dependencias, no una garantía de ausencia de fallos.
- Paquete de 141 archivos verificado con `deploy/verify-release.mjs`: hashes completos, sin archivos adicionales ni archivos de entorno/clave excluidos.
- Una copia independiente del paquete instaló 268 dependencias desde el lockfile con los workspaces shared/API/web y compiló correctamente, sin utilizar el node_modules del proyecto principal. La prueba se realizó en Windows con Node v24.22.0; no demuestra ejecución de systemd ni compatibilidad operativa del servidor Linux.
- Caddy aprobó la validación de la configuración. Permanecen avisos no bloqueantes de formato y cabecera X-Forwarded-For explícita.
- Las pruebas web aprobaron con avisos de React act; la compilación limpia avisó de postinstall de esbuild no aprobado, pero terminó correctamente con los binarios opcionales instalados.

## Entrega

ZIP: `outputs/MarketNear-hosting-20261201-final.zip` en el espacio de trabajo de Codex.

SHA256: `8FBFC2A4947DB1A8829C82B8317BF28E6202C2C55B58ECE3C913B8B72FACA949`.

Guía específica incluida: `deploy/HOSTINGER.md`. Operación, respaldo y reversión: `deploy/OPERATIONS.md`. Verificar integridad antes de instalar dependencias en el destino; el manifiesto no es una firma digital.

## Pendientes del destino

Confirmar VPS, dominio e IP/acceso SSH. Instalar en Linux, crear credenciales nuevas de producción y configurar DNS/TLS, MongoDB autenticado, almacenamiento persistente y systemd. Ejecutar check-production completo con el usuario de servicio. Probar desde otra red registro/correo/recuperación, fotos, chat y persistencia después de reiniciar. Probar respaldo/restauración aislada y configurar copia externa, retención y alertas. No se han vuelto a ejecutar respaldo/restauración ni flujos SMTP reales en esta revisión.

La API sigue limitada a una instancia. Android instalado es de pruebas: su publicación necesita origen HTTPS definitivo, firma de distribución y prueba con datos móviles. No distribuirlo como APK de producción.
