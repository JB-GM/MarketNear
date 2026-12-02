# Preparación Render — 2026-12-01

Resultado: entrega fuente 0.3.0 preparada para configurar y desplegar en Render. El usuario confirmó que revisó y aprobó la interfaz web/móvil. No se creó, cobró ni desplegó ningún recurso público.

Cambios: Blueprint raíz `render.yaml`, servicio único web/API, alojamiento opcional del cliente compilado mediante WEB_ROOT, arranque de Render, preparación idempotente de índices en pre-deploy y comprobación completa al arrancar. Puerto asignado por la plataforma, disco persistente, origen HTTPS automático y modo de proxy limitado al entorno Render de producción. Contratos de cuentas/publicaciones/chat conservados. Planes Impulso/Negocio permanecen como Próximamente.

## Evidencia actual

- `npm test`, `npm run test:android`: 74 pruebas API, 14 web, tres despliegue y siete Android (98), aprobadas. Nuevos casos: HTML/assets públicos, cache, archivos privados, errores API/fotos que conservan JSON, política de proxy y adaptación del entorno Render.
- `npm audit --omit=dev`: cero vulnerabilidades reportadas.
- `render.yaml` aprobado estructuralmente con AJV contra el esquema oficial descargado de https://render.com/schema/render.yaml.json. No se validó mediante una cuenta o servicio Render; no se comprobó disponibilidad de nombre, plan o recursos en una cuenta concreta.
- `check-production --process-env --offline` aprobado con configuración sintética y secretos efímeros no mostrados; comprueba configuración y presencia de web compilada, sin conectarse a SMTP ni MongoDB reales.
- Paquete de 154 archivos aprobado por verificación de hashes y exclusiones; sin .env reales, datos de usuarios, dependencias locales o claves.
- Copia independiente: instalación de 268 dependencias mediante npm ci con los workspaces de hosting y compilación shared/API/web aprobadas. Se verificó en Windows/Node v24.22.0, no en el runtime Linux de Render. El aviso local sobre postinstall de esbuild no impidió compilar. Permanecen avisos React act en pruebas web.
- ZIP `outputs/MarketNear-Render-produccion-0.3.0.zip` del espacio de trabajo Codex. SHA256: `C66E27CEFB20E99E21EC3FFECE3B50FDD7BF4ABD3318BE89F98832E1189E1C40`.
- Guía operativa incluida en `deploy/RENDER.md`. Copia previa de los archivos modificados en `work/render-ready/before` del espacio de trabajo de Codex.

## Pendientes que requieren el servidor

Conectar repositorio y servicio de pago con disco; crear Atlas/usuario/rangos permitidos, introducir secretos nuevos hexadecimales y SMTP de forma privada. Confirmar HTTPS, cabeceras/proxy y separación de cuotas por cliente, entrega real de códigos, dos cuentas, fotos, chat y persistencia tras reinicio. Configurar monitor y alertas.

Definir y probar el respaldo conjunto de Atlas/fotos con restauración aislada antes de aceptar datos reales. Los scripts systemd del VPS no se presentan como automatización Render; una copia semanal del proveedor o snapshots independientes no demuestran una recuperación consistente. Ver procedimiento y límites en la guía.

El APK de pruebas 0.3.0 no cambió. Puede configurarse con la URL HTTPS de Render al publicarla; una compilación estable requiere esa URL y una clave de distribución propia. No se integró Google Play ni pagos.
