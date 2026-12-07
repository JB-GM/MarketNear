# Feed Android con desplazamiento completo

## Problema y alcance
La bienvenida, el buscador y las acciones estaban fuera de FlatList y ocupaban una parte fija grande de la pantalla. Al deslizar solo se movían las publicaciones en el espacio restante. Corregir Explorar y Mis anuncios, conservar filtros, búsqueda, paginación y refresco. No cambiar la API ni la web.

## Plan y análisis
Usar una sola FlatList que incluya la cabecera como ListHeaderComponent, sin envolverla en otro ScrollView. Compactar la bienvenida y el buscador, mantener objetivos táctiles de al menos 44 dp y etiquetas accesibles. Conservar la cabecera durante carga/error para que se pueda corregir una búsqueda y reintentar. La barra de marca y la navegación principal permanecen disponibles.

## Tareas y aceptación
- [x] Integrar cabecera y estados en una sola lista desplazable.
- [x] Compactar controles sin perder búsqueda, filtros o Publicar.
- [x] Comprobar tipos y pruebas Android.
- [x] Generar APK 0.3.2, versionCode 8, con la firma existente y la API HTTPS actual.
- [x] Actualizar el teléfono sin desinstalar ni borrar datos.
- [x] Verificar físicamente que al deslizar desaparecen título/buscador y las publicaciones usan la altura disponible; volver arriba, buscar, filtrar y abrir un anuncio.
