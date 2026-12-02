# Evidencia Android 0.2.0 — 2026-12-01

- TypeScript aprobado en la copia de revisión y en el repositorio principal.
- Seis pruebas del cliente aprobadas: recuperación de sesión dañada, aislamiento por origen, codificación de búsqueda/filtros, política HTTPS, 401 del token vigente, errores/esperas sin reintentar escrituras y fusión de mensajes.
- Recorrido real HTTP con MongoDB temporal aprobado: registro, verificación, acceso con contraseña, perfil, tres fotos y descarga, edición, búsqueda, contactos, mensajes y retirada, completar interacción, reseña pública, reporte privado y cierre/retirada de publicación propia.
- Exportación Hermes y Gradle assembleRelease aprobados. Se conservó Expo SDK 56; correcciones de dependencias verificadas por auditoría y bundle nativo.
- Compilación con JDK 21 portable oficial de Eclipse Temurin, sin cambiar Java del sistema. JDK 25 fallaba en Prefab al generar CMake; con JDK 21 se completaron 279 tareas Gradle.
- APK ARM64 `MarketNear-Android-pruebas-v0.2.0.apk`, paquete `com.marketnear.android.test`, versionCode 4, versión 0.2.0, mínimo Android 24, target 36. Firma v2 verificada con apksigner y metadatos con aapt.
- SHA256 del APK: `02A90F66BC666AB89BE03DFC7176F13AB051D9DA14C103D4791D1BF57B8668F5`.
- Actualización instalada con `adb install -r` en el POCO conectado, conservando datos. Inicio de MainActivity con Status ok y proceso activo; versión 0.2.0/código 4 confirmados con dumpsys. Túnel USB a la API restablecido.

La instalación/arranque no sustituyen revisión visual ni ejecución del selector de fotos, teclado, permisos, modales o todos los flujos en un teléfono. Se requiere esa revisión del usuario antes de una distribución pública. El APK actual sigue siendo de pruebas con API USB, paquete separado y firma de desarrollo. La versión pública necesita dominio HTTPS y firma propia.
