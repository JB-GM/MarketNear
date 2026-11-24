# 009 — MarketNear Android

Primera entrega instalable para validar el producto en Android. La web conserva su prioridad de despliegue; no se despliega ningún servicio en esta fase. iOS y Play Store quedan fuera.

- FR-001: Entrada por correo/OTP, perfil obligatorio y sesión en almacenamiento seguro nativo. El cierre de sesión y los 401 limpian los datos de la cuenta.
- FR-002: Explorar y abrir publicaciones con imágenes, ubicación aproximada y paginación. El dueño puede publicar y editar datos, añadir fotos y reintentar una subida fallida sin duplicar la publicación.
- FR-003: Contactar, listar conversaciones y enviar/recibir mensajes. El polling se pausa al salir de la conversación o pasar a segundo plano; respeta cursores, reinicios y límites de la API.
- FR-004: Construir un APK de prueba instalable que no requiere Metro. La variante local acepta únicamente origen de desarrollo privado; la variante de producción exige HTTPS.
- FR-005: Probar regresión web, transporte/estado Android, compilación y, si hay dispositivo conectado, instalación y recorrido. Diferenciar evidencia automatizada de validación en un teléfono.

Fuera de la primera entrega: reportes, reseñas, cierre/borrado de publicaciones y chat, notificaciones, iOS y despliegue.
