# Verificación: fase 2 — zonas y perfil
Fecha: 2026-10-20. Proyecto editado directamente en su nueva ubicación.

## Consistencia previa
Constitución respetada sin excepciones. Diez requisitos funcionales y cinco criterios
de éxito cubiertos por 13 tareas; sin requisitos huérfanos ni decisiones pendientes.
Checklist de requisitos: 7/7. No hay hooks de extensión configurados.
Feature activa: specs/002-zones-profile. No se creó rama ni commit.

## Evidencia ejecutada
- Baseline fase 1: 14/14 pruebas aprobadas antes de modificar comportamiento.
- Nuevos escenarios HTTP escritos primero: cinco fallos 404 esperados, auth permaneció verde.
- npm test: build shared/API, tipos estrictos de código y tests, 22/22 pruebas aprobadas.
- npm run test:smoke: proceso separado compilado, HTTP real; recorrido aprobado en 1166 ms.
- npm run seed:zones: ejecutado correctamente en la base local configurada; inserts
  idempotentes sin borrar cuentas, modificar secretos ni reemplazar centros existentes.
- Comprobación oficial de prerequisitos Spec Kit reconoce feature, plan, contratos y tareas.

## Cobertura
- FR-001: zones.service/controller/routes, publicZoneSchema y prueba de catálogo seguro.
- FR-002/003: zones.seed, índice único y 2dsphere; tres repeticiones y cinco seeds concurrentes;
  mismos cuatro IDs y centro corregido preservado.
- FR-004: JWT existente, identidad desde res.locals, PATCH sin userId; tests de sesión,
  cuenta ajena y eliminación sin recreación.
- FR-005/007: schemas compartidos estrictos, límites, controles, null/extras y NoSQL probados.
- FR-006: exists de zona antes de escribir; zona inexistente no modifica nombre ni zona.
- FR-008: primer guardado completo, parciales posteriores y cambios simultáneos preservados.
- FR-009: auth mantiene contrato y perfil al volver a iniciar sesión.
- FR-010: regresiones auth, errores seguros, serializer sin coordenadas y smoke.

## Criterios de éxito
SC-001: cuatro zonas e IDs estables comprobados en DB efímera.
SC-002: recorrido de login, catálogo y actualización/consulta de perfil en 1166 ms.
SC-003: entradas inválidas y acceso no autorizado sin mutación comprobados.
SC-004: catálogo contiene solo id/name/municipality; /me no devuelve centro ni coordenadas.
SC-005: persistencia tras nuevo OTP y cambios concurrentes de campos distintos comprobados.

## Límites deliberados
Centros aproximados pendientes de verificación por el usuario. El seed no sobrescribe
una corrección manual. No hay CRUD público de zonas ni interfaz web.
No se bloquea login por perfil vacío; bloqueo de futuras publicaciones/interacciones
se añadirá con esos recursos, y onboarding visual en fase web.
Gmail real sigue pendiente como en fase 1; esta fase no cambia el transporte ni requiere
enviar correo real en sus pruebas. Misma propiedad modificada simultáneamente:
última escritura gana, según contrato.

