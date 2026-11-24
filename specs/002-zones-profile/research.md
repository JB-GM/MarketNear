# Research: zonas y perfil
Fecha: 2026-10-20.

## GeoJSON y privacidad
**Decision**: center GeoJSON Point privado con índice 2dsphere.
**Rationale**: Se prepara cálculo geoespacial futuro sin enviar centroides.
Validar dos finitos en orden [longitud, latitud], rangos -180..180 y -90..90.
**Alternatives considered**: GPS contradice alcance; campos numéricos públicos filtran ubicación.
Fuentes: https://www.mongodb.com/docs/manual/reference/geojson/
https://www.mongodb.com/docs/manual/core/indexes/index-types/geospatial/2dsphere/
select:false es defensa adicional, no frontera suficiente: usar projection y serializer.
Fuente: https://mongoosejs.com/docs/api/query.html#Query.prototype.select()

## Seed repetible
**Decision**: Clave única municipality+name y $setOnInsert.
**Rationale**: Inicializa faltantes y conserva IDs y correcciones manuales del centro.
**Alternatives considered**: replaceOne y $set de coordenadas pisan correcciones.
Fuente: https://www.mongodb.com/docs/manual/reference/operator/update/setoninsert/
Los centros son aproximaciones de desarrollo, no geocodificación ni límites certificados.
Necaxa se etiqueta Juan Galindo; referencia municipal:
https://www.inegi.org.mx/contenidos/app/mexicocifras/datos_geograficos/21/21091.pdf

## Perfil y concurrencia
**Decision**: Validar estado completo y aplicar solo campos enviados con actualización atómica.
**Rationale**: Permite PATCH parcial después del onboarding sin perder cambios de otro campo.
**Alternatives considered**: Reemplazar todo el perfil desde una lectura previa pierde actualizaciones.
Fuente: https://mongoosejs.com/docs/tutorials/findoneandupdate.html
No modificar forma de respuesta /me ni auth. La consulta propia puede incluir su zoneId;
no existe endpoint de perfiles de terceros en esta fase.

## Incertidumbres
No quedan decisiones bloqueantes. Centros pendientes de verificación del usuario.
No se instalan dependencias nuevas. Baseline fase 1: 14 pruebas aprobadas en carpeta actual.

