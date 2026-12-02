# Verificación — UI y ajustes 0.3.0

- Compilación final web aprobada: 136 módulos, logo compartido con Android, CSS y JS de producción generados.
- 14 pruebas web aprobadas: incluye guardar/restaurar tema, responder al cambio de tema del sistema y planes informativos sin cobros ni solicitudes a la API. Los recorridos anteriores de cuenta, publicación/foto, búsqueda y chat/reseñas/reportes siguen aprobados, con API/Mongo reales en el entorno de pruebas. Permanecen avisos React act no bloqueantes.
- TypeScript Android aprobado y siete pruebas de cliente/configuración correctas. Se comprueba el aislamiento por origen y la política de URL del servidor de pruebas; configuración de servidor deshabilitada en builds no internos.
- Gradle assembleRelease con ARM64 y ARMv7 aprobado. APK 0.3.0, código 6, paquete `com.marketnear.android.test`, Android mínimo 24 (7.0), objetivo 36, firma v2 válida.
- APK final SHA256: `9D70378EC20FB2C5C7993B753BF9182F1FBD5A771D11B67D3905A9EF042C558B`.
- APK final instalado con actualización conservadora `adb install -r`: Success. Inicio de MainActivity: Status ok, proceso activo. La consulta de AndroidRuntime/ReactNativeJS después del inicio no devolvió errores.
- API local `/ready` y web local 5173 respondieron HTTP 200. No se modificaron API, contratos ni base de datos de usuarios durante esta etapa.
- Copia previa de los archivos de interfaz en `work/ui-refresh/before` del espacio de trabajo de Codex.

## Límites y pendientes

La revisión visual en navegador no se completó: el host de navegador integrado no estuvo disponible, `orca` no fue reconocido como comando y Computer Use se detuvo al no poder identificar con suficiente confianza la URL actual de Opera. No se intentó eludir ese bloqueo. Las pruebas de componentes y compilación no equivalen a revisión visual renderizada.

La instalación y el arranque Android se comprobaron en el POCO conectado; no se realizó revisión visual completa de todas las pantallas en ambos temas, selector de fotos, teclado o equipos ARMv7. Validar esos recorridos antes de una distribución amplia.

Otros teléfonos pueden instalar el APK. Para usar cuentas/publicaciones/chat fuera del túnel USB aún se necesita desplegar la API y configurar su URL HTTPS en **Ajustes → Servidor de pruebas**. Esta revisión no desplegó Render ni verificó un segundo dispositivo contra una API pública.

Contacto de soporte pendiente de un canal real; solo las preguntas frecuentes están habilitadas. Impulso y Negocio son próximos planes sin compra, precios ni privilegios activos. No se implementó facturación ni alteración de ranking.
