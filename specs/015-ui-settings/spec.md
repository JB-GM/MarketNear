# 015 — Apariencia, ajustes y planes próximos

Solicitud: mejorar la presentación de web y Android manteniendo los recorridos actuales. Render es el destino elegido, pero su despliegue queda fuera de esta etapa de interfaz. Android se distribuye como APK de pruebas, sin Google Play por ahora.

Implementación:

- Paleta azul con acentos verdes/ámbar, portada con más contraste, tarjetas, controles y formularios más cuidados.
- Tema claro, oscuro y automático según el dispositivo, con preferencia local persistente. El cambio no cierra la sesión. Web sincroniza pestañas y cambios del sistema; Android sigue el sistema y serializa los guardados de apariencia.
- Ajustes accesibles desde acceso/perfil; información de versión, descripción y preguntas frecuentes. Contacto de atención marcado pendiente hasta recibir un canal real.
- Gratis disponible; Impulso y Negocio marcados Próximamente, sin precios ni cantidades comprometidas, sin botones de compra, cobros, beneficios activos ni cambios de posición de anuncios.
- API y contratos de negocio conservados. Los recorridos previos permanecen en sus pruebas.
- APK interno 0.3.0, código 6, paquete `com.marketnear.android.test`, Android 7+, ARM64 y ARMv7. Configuración de servidor exclusiva de la versión de pruebas; acepta origen HTTPS o HTTP privado, sin rutas, consultas ni credenciales. Un cambio de origen borra la sesión local; no transmite el token anterior al nuevo servidor.
- No hay Google Play Billing ni proveedor de cobros integrado.

Pendientes: dominio/URL de Render y contacto de soporte reales; revisar visualmente las pantallas claras/oscuras y los tamaños de texto en dispositivos. Los planes de pago necesitan definición posterior de precios, condiciones, límites y funcionamiento en el servidor.
