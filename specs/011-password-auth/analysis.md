# Consistencia

FR-001..006 se verifican en API y esquemas compartidos; FR-007 en pruebas de componentes y comprobación de tipos Android. Caducidad, uso único, cinco intentos, concurrencia, propósito y revocación requieren casos propios. Las rutas anteriores se retiran para impedir que la contraseña se eluda. La recuperación conserva el ID de usuario y por tanto sus relaciones. No se modifican índices existentes ni se necesita borrar datos. JWT anteriores sin versión equivalen a versión cero y se invalidan al crear/restablecer contraseña.
