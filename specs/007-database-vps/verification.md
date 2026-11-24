# Verificación de la fase 007

- npm test: compilación y pruebas API/web aprobadas. Incluye URI de producción, índices faltantes, preparación repetida, conservación de datos e índices extra, TTL/único, plan de consultas y readiness.
- npm run test:smoke: recorrido HTTP de la API con MongoDB temporal y comprobación de /ready.
- npm run test:web:smoke: web y proxy a la API comprobados por HTTP.
- Los planes de consultas se comprobaron con hint y sin etapa SORT; no se afirma rendimiento bajo carga.
- No se borró la base de desarrollo ni se desplegó en un VPS. Autenticación y permisos reales del VPS quedan por verificar en ese entorno.
