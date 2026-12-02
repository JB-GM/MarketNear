# Plan

1. Actualizar contratos Zod compartidos y documentar endpoints.
2. Usar scrypt asíncrono de Node con sal aleatoria de 16 bytes (N=32768, r=8, p=3); códigos con propósito y estado de credencial asociado.
3. Registrar la contraseña pendiente en el desafío hasta verificar el correo. No sobrescribir cuentas verificadas desde registro.
4. Recuperar mediante comparación atómica de la credencial original; incrementar versión de sesión al modificar la contraseña.
5. Reemplazar formularios de web y Android, conservando el diseño existente.
6. Ejecutar compilación, regresiones, pruebas de concurrencia y recorridos HTTP con MongoDB temporal. No enviar correos reales durante pruebas.

La fuente del contrato es packages/shared/src/auth.ts. Los cambios se preparan en una copia de trabajo y se aplican selectivamente al repositorio principal, conservando el rediseño web existente.

Referencias: [scrypt de Node.js 24](https://nodejs.org/download/release/v24.15.0/docs/api/crypto.html) y [contraseñas de aplicación de Gmail](https://support.google.com/mail/answer/185833?hl=es). No se añadió una dependencia criptográfica externa.
