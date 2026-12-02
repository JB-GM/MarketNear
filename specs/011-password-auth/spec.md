# 011 — Cuentas con contraseña

Decisión confirmada por el usuario el 2026-11-25: web y Android usan correo y contraseña. Se conservan cuentas, perfiles y publicaciones existentes.

- FR-001 Registro con correo normalizado y contraseña de 12 a 128 caracteres; no crear sesión antes de confirmar el correo.
- FR-002 Código de seis dígitos, diez minutos, cinco intentos, HMAC, consumo único y reenvío que invalida el anterior.
- FR-003 Acceso por correo y contraseña solo para cuentas verificadas. Retirar las rutas de acceso sin contraseña.
- FR-004 Recuperación mediante código enviado al correo verificado. También permite establecer la primera contraseña de una cuenta existente.
- FR-005 Códigos separados por finalidad; un código de verificación no sirve para recuperar contraseña. Restablecer invalida todas las sesiones anteriores.
- FR-006 No guardar contraseñas ni códigos en claro ni exponer hashes. Limitar solicitudes y accesos por IP y correo. Respuestas genéricas para solicitudes y credenciales incorrectas.
- FR-007 Pantallas de acceso, registro, confirmación y recuperación en web y Android, con confirmación de contraseña, reenvío y mensajes claros.

La entrega real de correo requiere SMTP configurado. En desarrollo se conserva el remitente de consola, nunca se devuelve el código por HTTP.
