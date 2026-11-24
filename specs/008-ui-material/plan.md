# Plan 008 — Interfaz azul

- Conservar React y CSS; usar propiedades personalizadas, grid, flex, media queries y estados nativos. No existe una versión de CSS que el navegador deba activar para aplicar este diseño.
- Reusar componentes existentes y aplicar la capa visual en `material.css`. Reemplazar la antigua paleta verde en las reglas base restantes.
- Ajustar la navegación, la barra de filtros, las acciones del editor, el perfil y el detalle. Conservar el orden de teclado según el orden de lectura y no modificar contratos.
- Usar [roles de color](https://m3.material.io/styles/color/roles) y [jerarquía de botones](https://m3.material.io/components/buttons/overview) de Material 3 como referencia, sin afirmar conformidad completa.
- La constitución se mantiene: fase documentada, sin cambios de datos, privacidad o auth.
