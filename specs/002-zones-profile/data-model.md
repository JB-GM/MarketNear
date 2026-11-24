# Data Model: zonas y perfil

## zones
- _id ObjectId estable, generado al insertar.
- name string requerido trim, 2..100.
- municipality string requerido trim, 2..100.
- center GeoJSON Point requerido, type literal Point y coordinates dos números finitos.
  Longitud -180..180, latitud -90..90. Privado, select:false.
Índices: center 2dsphere y {municipality:1,name:1} único.
Sin timestamps para no introducir escrituras en cada seed repetido.
Cuatro filas iniciales: Huauchinango Centro/Huauchinango, Necaxa/Juan Galindo,
Tenango de las Flores/Huauchinango y Xicotepec Centro/Xicotepec.
Seed aplica $setOnInsert; no elimina, renombra ni cambia centros existentes.
Coordenadas aproximadas residen únicamente en backend.

## users (extensión)
name conserva null antes de onboarding; cuando se guarda exige trim, 2..80 y sin controles.
zoneId conserva null antes de onboarding; al guardar referencia zona existente.
email, _id, emailVerified y createdAt no son editables.
No hay nueva migración ni cambio del JWT.
Perfil vacío → primer guardado completo → ediciones parciales que mantienen completitud.
Cada PATCH cambia solo claves presentes; sin upsert, sin update de otro usuario.

