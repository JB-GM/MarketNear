# Preparación del lanzamiento

## Objetivo
Publicar la versión existente en Render y Atlas, conservando la interfaz aprobada y los planes sin cobros. No contratar recursos adicionales sin autorización.

## Requisitos
- Comprobar HTTPS, disponibilidad, catálogo, autorización, CORS, archivos privados y recursos compilados con un comando reproducible de solo lectura.
- Mantener accesibles los controles de acceso en pantallas móviles.
- Verificar registro y recuperación con correo real, dos cuentas, fotos, chat y persistencia tras despliegue.
- Definir y ensayar respaldos conjuntos de base y fotos, cifrados y fuera del proveedor.
- Confirmar alcance Android, origen público, firma de producción y canal de soporte.

## Plan y análisis
Primero ejecutar las pruebas existentes y la auditoría de dependencias. Corregir la superposición del acceso público a ajustes en móvil mediante flujo normal de documento. Añadir una comprobación HTTP que rechace destinos no HTTPS, no envíe credenciales, no escriba datos y termine con error cuando falle una garantía. Después verificar visualmente el cambio y el despliegue. La disponibilidad no sustituye pruebas de correo, dispositivo o restauración.

## Decisiones del propietario
- Solo se publica la web. El APK se distribuye de forma privada a por lo menos tres dispositivos.
- Web y Android usan la misma API HTTPS: https://marketnear.onrender.com.
- Remitente de verificación/recuperación y soporte: correogenenal@gmail.com.
- Preparar la opción de respaldo más conveniente sin contratar recursos de pago. Preferir una copia cifrada fuera de Render y verificar su recuperación; no declarar protección automática si depende de una computadora apagada o de acceso todavía no configurado.

## Continuidad inicial
El proceso Render programa una captura diaria cifrada de las ocho colecciones dentro de una transacción de snapshot y de los archivos inmutables referenciados por las publicaciones. Una foto ausente o un error aborta la copia completa. Los archivos parciales nunca se consideran respaldos. Se reserva espacio de disco y se conservan siete copias. El recolector SSH verifica SHA256 y conserva hasta treinta copias cifradas en la PC. La clave privada permanece fuera del proveedor. Debe ensayarse una restauración del archivo descargado antes de aprobar el lanzamiento; ver `deploy/BACKUPS.md`.

## Tareas
- [x] Compilación, 76 pruebas API, 14 web, 3 despliegue y 7 Android; smoke de fases 1–5.
- [x] Auditoría de dependencias de producción sin vulnerabilidades reportadas.
- [x] Corregir y revisar visualmente el acceso a ajustes en móvil.
- [x] Ejecutar comprobaciones HTTP reproducibles contra Render.
- [x] Confirmar alcance y decisiones operativas con el propietario.
- [ ] Ensayar correo, dos cuentas, persistencia, respaldo y restauración reales.
- [ ] Preparar y verificar Android si forma parte del lanzamiento.
