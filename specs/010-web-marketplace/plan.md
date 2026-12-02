# Plan — 010 web marketplace

## Technical Context

React, TypeScript y CSS existentes. Shell con encabezado de búsqueda, navegación lateral y barra inferior responsive. Feed con categorías, tarjetas y vista de lista. Reutilizar Icon, PageHeading, ApiClient, esquemas compartidos y componentes de estados.

## Constitution Check

Especificación previa, ubicación aproximada, autorización por recurso y contratos compartidos respetados. Sin modificaciones de almacenamiento ni nuevas dependencias.

## Implementation

1. Shell y ruta de búsqueda con parámetros codificados. Perfil incompleto mantiene el flujo de completar datos.
2. Catálogo, categorías, panel lateral contextual, presentación de lista y acciones de propietario.
3. Ajustar jerarquía del detalle y editor. Reutilizar lógica de contacto, guardado y confirmación.
4. Hoja marketplace.css después de estilos existentes, con espaciado, estados, responsive y accesibilidad coherentes.
5. Pruebas existentes, regresión de búsqueda y presentación, compilación y revisión en navegador.

## Data and Contracts

Entidades y endpoints existentes. El parámetro q y category en el hash inicializan filtros ya admitidos por listingQuerySchema. Los enlaces desconocidos siguen pasando por parseRoute.
