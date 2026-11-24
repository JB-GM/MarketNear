# Research: decisiones de auth OTP
Fecha: 2026-10-20. Investigación de diseño, no pruebas del código.

## Persistencia y atomicidad
**Decision**: Un OTP por email con índice único; consumo e incremento CAS en un documento.
**Rationale**: Mongo standalone permite atomicidad por documento sin replica set.
TTL no garantiza borrado inmediato: validar expiresAt explícitamente.
**Alternatives considered**: Leer y borrar sin condiciones permite doble sesión;
transacción multi-documento requiere configuración innecesaria para esta fase.
Fuente: https://www.mongodb.com/docs/manual/core/write-operations-atomicity/
Fuente: https://www.mongodb.com/docs/manual/core/index-ttl/

## Código y comprobante
**Decision**: crypto.randomInt, HMAC SHA-256 con secreto separado y timingSafeEqual.
**Rationale**: Espacio de un millón de códigos exige secreto y límites; ceros se conservan.
Comparar buffers iguales no vuelve automáticamente constante el resto de la petición.
**Alternatives considered**: Math.random y hash sin secreto no cumplen constitución.
Fuente: https://nodejs.org/api/crypto.html

## Correo y abuso
**Decision**: EmailSender con implementación Gmail y consola solo en desarrollo sin SMTP.
**Rationale**: Permite probar sin credenciales y sustituir proveedor después.
Gmail se usa para este MVP local; no hay compromiso de carga de producción.
**Alternatives considered**: Acoplar nodemailer al servicio dificulta pruebas; una cola
persistente se difiere por alcance.
Fuente: https://nodemailer.com/guides/using-gmail
Límites por IP/email en memoria para un proceso; intentos OTP persistidos.
Fuente: https://github.com/express-rate-limit/express-rate-limit

## Integración Spec Kit
**Decision**: Inicializador oficial instalado, integración codex skills y scripts PowerShell.
**Rationale**: Genera plantillas e instrucciones reales; no simular una estructura a mano.
Versión instalada declarada en .specify/init-options.json: 1.2.3.dev0.
**Alternatives considered**: Copiar únicamente archivos con nombres similares no instala
el flujo. No actualizar CLI ni fijar versiones de aplicación sin verificar instalación.
Fuente: https://github.com/github/spec-kit

## Límites deliberados
Sin revocación JWT individual; sin transacción entre consumo y creación de cuenta.
Fallo después del consumo cierra acceso y exige otro código; documentado en plan.
No quedan decisiones sin resolver para comenzar implementación. Versiones disponibles,
Mongo corriendo y SMTP real se comprueban durante las tareas; no se asumen verificados.

