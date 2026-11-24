# Contrato de web local
## Navegación
#/explorar, #/perfil, #/publicar, #/mis-publicaciones, #/chats, #/publicaciones/:id, #/editar/:id, #/chat/:id, #/resenas/:id. Acceso sin sesión muestra Auth; perfil incompleto fuerza Profile. Enlaces atrás/adelante funcionan con hashchange.
## API
Solo rutas relativas /api y /uploads con proxy Vite a127.0.0.1:3000. MARKETNEAR_API_TARGET opcional solo loopback para QA; no credenciales ni prefijos arbitrarios. Puerto5173 estricto, host127.0.0.1. Build con Vite; preview loopback con mismo proxy.
ApiClient valida respuestas con schemas shared. JSON Content-Type solo para JSON, FormData deja navegador fijar boundary. Authorization solo si token presente. No reintentar escrituras; abort no invalida sesión;401 invalida solo token usado aún vigente. Error seguro con Retry-After y feedback visible; no internos.
## Pantallas
Auth email/código con reenvío60s, cambiar correo; Profile nombre/zona; Feed filtros y cargar más; Listing detalle/fotos/contactar/reportar/reseñas o acciones dueño; ListingForm crear/editar/retirar fotos/subir; Chats listado y chat; Reviews resumen/páginas y formulario en chat completado.
Retirar publicación/mensaje requiere dialog de confirmación con foco y cancelación. Completar solo vendedor y confirmación explícita. HTML usuario siempre texto React. Formulario bloqueado durante envío, errores asociados y estados anunciados.
## Sesión y concurrencia
Storage por pestaña; fallo storage permite memoria. /me valida arranque; red caída ofrece reintentar/salir, no limpia sesión válida. Sesión/key de App desmonta pantallas privadas; lecturas abortadas descartan resultados viejos. Perfil exige elegir nombre/zona antes de feed.
## Polling
Cada4s después de consulta, páginas100 secuenciales, nextAfter/epoch exactos servidor. Reset vacía mapa; mergeID, orden createdAt/id. No mover cursor al enviar, no solapar bucles y abortar/desestimar al navegar. Mensaje retirado muestra marcador.429 espera Retry-After; sin retry automático de envío.
## Seguridad y límites
Se conservan permisos servidor; esconder botón no es autorización. Sin SMTP nuevo, admin, móvil, nube ni GPS. sessionStorage accesible aJS; sin XSS conocido, no equivale a cookie HttpOnly. Foto subida puede fallar tras guardar: mostrar éxito parcial y editarID, nunca repetir creación silenciosa.
