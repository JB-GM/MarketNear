# 012 — Preparación de producción

Solicitud 2026-12-01: preparar MarketNear para hosting profesional, preservando autenticación, datos, diseño y clientes existentes.

- FR-001 Configuración explícita de origen HTTPS, CORS de producción, interfaz de escucha y proxies confiables.
- FR-002 No permitir que cabeceras falsificadas eludan cuotas; clientes distintos detrás del proxy no deben compartir cuota por error.
- FR-003 Identificador de petición y registro de resultados sin cuerpos, correos, consultas, contraseñas ni tokens.
- FR-004 Verificación previa de configuración, índices, escritura de almacenamiento y autenticación SMTP sin enviar correos ni modificar datos de usuarios.
- FR-005 Proporcionar configuración de despliegue, persistencia, respaldo/restauración y procedimiento de publicación adaptados al hosting confirmado.
- FR-006 Probar regresiones y registrar por separado verificación local, del contenedor y del servidor público. No declarar desplegado sin evidencia remota.

Pendiente de decisión: confirmar VPS y dominio. La primera etapa admite una sola instancia API, debido a las colas de chat y cuotas actuales en memoria. No se publica ni contrata infraestructura sin datos del destino.
