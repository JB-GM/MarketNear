# Data Model: listings
sellerId ObjectId requerido/inmutable; type articulo|servicio; category uno de hogar,
tecnologia, ropa, vehiculos, alimentos, servicios, otros.
title trim 3..80; description trim 10..1000; price finito >=0 o null.
images string[] máximo3, solo /uploads/UUID.webp del servidor.
zoneId ObjectId de zona existente; status activa|cerrada, defecto activa.
createdAt Date servidor/inmutable; version entero >=0 para CAS; deletedAt Date|null privado.
Índices status+createdAt+_id, category y texto title/description.
Retiro lógico: deletedAt fecha, status cerrada, images vacías. No borrar referencia.
Cerrar oculta feed general; detalle sigue consultable. Mine permite cerradas.
Publicaciones conservan zona original aunque cambie perfil. No copiar coordenadas a listing.
No crear modelos de interacción/chat en esta fase.

