# Data Model: Auth OTP
Estado: implementado en Mongoose y verificado contra MongoDB local.

## users
- _id: ObjectId, identidad estable.
- email: string normalizado trim + lowercase, válido, máximo 254 caracteres.
- emailVerified: boolean, true tras consumir OTP correcto.
- name: string o null, null hasta fase 2.
- zoneId: ObjectId o null, null hasta fase 2.
- createdAt: Date UTC, inmutable.
Índice único email. No devolver documento Mongoose sin serializer explícito.
No guardar contraseña ni token. Perfil incompleto no impide entrar en fase 1.

## otps
- _id: ObjectId.
- email: string normalizado, válido, máximo 254 caracteres.
- codeHash: string hexadecimal HMAC SHA-256 de 64 caracteres; nunca código en claro.
- generation: string UUID aleatoria, cambia en cada emisión.
- version: entero >= 0, incrementa en cada intento fallido.
- expiresAt: Date UTC, emisión + 600 segundos.
- attempts: entero de 0 a 5; cinco bloquea.
Índices: email único; expiresAt TTL expireAfterSeconds=0.
TTL es limpieza eventual: cada lectura y mutación comprueba fecha.
No exponer este modelo por REST.

## Transiciones
Ausente → emisión activa; activa → reemplazo con nueva generation;
activa → fallo con attempts+1 y version+1; quinto fallo → bloqueada;
activa → consumo por deleteOne CAS → ausente; vencida → inválida sin esperar TTL.
Reemplazo reinicia attempts/version. CAS incluye generation y version para que una
lectura anterior no altere ni consuma el estado nuevo.
Conflicto de creación por email único se maneja reintentando actualización del documento
existente, nunca insertando otro OTP. Índices deben estar listos antes de servir HTTP.

## Sesión y límites
JWT no se persiste: sub, iat, exp, iss y aud. No incluye email, perfil ni zona.
Stores de rate limit separados en memoria: IP y HMAC(email) con contador/ventana;
cooldown email de 60 segundos. Purgar claves vencidas y limpiar al cerrar pruebas.

