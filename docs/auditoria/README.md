# Auditorías de requisitos

| Archivo | Fecha | Requisitos | Resultado |
|---|---|---|---|
| [2026-12-10-mn-010-012-019.json](2026-12-10-mn-010-012-019.json) | 10 dic 2026 | MN-010 Nueva publicación · MN-012 Editar oferta propia · MN-019 Cercanía privada | Aprobados |

Pruebas ejecutadas contra producción (https://marketnear.onrender.com) con las cuentas de demostración, a través de la API pública:

- **MN-019:** el feed y el detalle no contienen coordenadas, distancia exacta, zona privada ni correo; solo `zoneName` y `distanceBucket`. Misma zona → `<1km`.
- **MN-010:** 10 envíos inválidos rechazados (400/401) y el número de publicaciones de la cuenta no cambió.
- **MN-012:** la edición del título persiste al releer desde otra cuenta; una cuenta ajena recibe 403. El título se restauró al terminar.
