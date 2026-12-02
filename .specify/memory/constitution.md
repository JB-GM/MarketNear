<!-- Sync Impact Report: plantilla → 1.0.0; cinco principios nuevos; sin TODO.
Informe temporal: retirar antes de eventual commit. -->
# MarketNear Constitution

## Core Principles

### I. Especificación antes de código
Cada funcionalidad DEBE seguir Spec Kit: spec, aclaraciones necesarias, plan, tasks,
análisis de consistencia, implementación y verificación. Los .md viven en el repositorio.
Una tarea solo se completa con evidencia. Cambios de alcance actualizan documentos.

### II. Privacidad de ubicación
No GPS. Zonas fijas elegidas por el usuario. Los centroides y Haversine solo existen
en servidor. Nunca enviar coordenadas ni la zona privada de otro usuario.
La publicación muestra su zoneName y un rango: <1km, 1-3km, 3-6km o >6km.
Misma zona implica <1km.

### III. Seguridad verificable
Zod compartido valida toda entrada; Helmet, CORS restringido y errores sin internos.
Auth y mensajes llevan rate limit. Autorización por recurso, rechazo de operadores NoSQL
y regex escapadas. Secretos solo en .env excluido de Git.
OTP: crypto, seis dígitos, HMAC, diez minutos, cinco intentos, uno activo por email,
comparación en tiempo constante y consumo único atómico. JWT: siete días.
Solo desarrollo sin SMTP permite imprimir OTP; jamás devolverlo al cliente.
Desde la fase 011 el acceso requiere correo y contraseña. Los códigos solo verifican
el correo o permiten establecer una contraseña; su finalidad forma parte del HMAC.
Contraseñas: scrypt asíncrono y sal aleatoria, nunca texto plano. Restablecer incrementa
la versión de sesión e invalida los JWT anteriores, conservando la identidad del usuario.

### IV. Contrato único y modularidad mínima
TypeScript estricto, ESM, npm workspaces. packages/shared (@marketnear/shared) contiene
schemas y tipos públicos compartidos por API, web y móvil. Rutas → controladores →
servicios → modelos. EmailSender desacopla Gmail SMTP. Evitar abstracciones innecesarias.

### V. Entregas verificadas
Una fase por entrega; no avanzar hasta verificar la anterior. Auth exige pruebas de
expiración, límites, concurrencia, uso único y errores. Documentar fallos de entorno;
no presentar diseño ni pruebas pendientes como software funcionando.

## Alcance y restricciones
MarketNear para Huauchinango y Xicotepec. Desarrollo local en Windows y PowerShell;
destino de operación en VPS con MongoDB privado y clientes web y móvil vía API.
Stack solicitado: Node 24 LTS, TypeScript 6, MongoDB 9, Express 5, Mongoose 9, Zod 4,
React 19, Vite 8. Verificar versiones y compatibilidad durante implementación.
Incluye OTP, perfil y zona, publicaciones con imágenes, feed filtrado y distancia,
interacciones persistentes, chat de texto por polling, reseñas y reportes.
Excluye pagos, envíos, INE, disputas, historial de transacciones, imágenes en chat,
notificaciones de visitas, administración y websockets. Empresas son usuarios normales.

## Flujo de trabajo
Orden: auth; zonas/perfil; publicaciones/imágenes/feed; interacciones/chat;
reseñas/reportes; web; preparación de base para VPS; móvil en una fase posterior.
Cada fase tiene specs/NNN-nombre y trazabilidad entre requisitos y tareas.
Compilación, pruebas relevantes y recorrido reproducible son obligatorios al cerrar.
Esperar «siguiente» para pasar a la siguiente fase.

## Governance
Las instrucciones explícitas del usuario prevalecen. Documentar motivo e impacto de
enmiendas y actualizar artefactos afectados. MAJOR cambia principios incompatibles,
MINOR agrega reglas, PATCH aclara. No añadir aprobaciones para decisiones rutinarias.
Revisar constitución antes de implementar; justificar complejidad adicional en plan.
No modificar plantillas oficiales para personalizar una funcionalidad.

**Version**: 1.2.0 | **Ratified**: 2026-10-20 | **Last Amended**: 2026-11-25

