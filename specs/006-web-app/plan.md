# Implementation Plan: Web local
Date: 2026-10-20. Branch: sin rama. [Spec](spec.md).
## Summary
React19/Vite8 SPA conectada a API existente, contratos Zod compartidos. Navegación hash sin router extra, fetch/AbortController, CSS propio y sesión por pestaña. Sin cambios de contrato API.
## Technical Context
TypeScript6 estricto/ESM, Node24, React19.3.1/react-dom, Vite8.3.4 y plugin-react6.1.2 verificados en registro. Mongo/API existentes. Tests node:test+tsx; DOM con jsdom/testing-library; QA real mediante CUA. Windows/PowerShell, npm workspaces.
Performance: páginas20, imágenesmáx3; polling no superpuesto4s tras respuesta, drenaje secuencial. Sin benchmark ni despliegue. Layout320px+ y desktop; fotos solo de publicaciones reales, vacíos honestos.
## Constitution Check
PASS antes de investigación y después del diseño: Spec Kit antes de código; privacidad sin centroides; shared valida entradas/respuestas; modularidad cliente por pantallas/cliente/sync; verificar regresión56 y web. Sin excepciones. No tocar secretos ni datos reales.
## Project Structure
- apps/web/package.json, tsconfig.json, vite.config.ts, index.html.
- apps/web/src/lib/api.ts, session.ts, chat-sync.ts, routes.ts.
- apps/web/src/App.tsx, context.tsx, components.tsx, styles.css, main.tsx.
- apps/web/src/pages/Auth.tsx, Profile.tsx, Feed.tsx, Listing.tsx, ListingForm.tsx, Chats.tsx, Reviews.tsx.
- apps/web/tests/client.test.ts, ui.test.tsx y qa-server.ts (API/Mongo temporales+Vite para QA).
- root package.json/package-lock.json para comandos/workspace.
- specs/006-web-app: spec,plan,research,data-model,contracts/web,quickstart,tasks,verification y checklist.
## Phase 0 Research
Agente requerido por skill plan; fuentes y alternativas en research.md. Sin decisiones abiertas.
## Phase 1 Design
Hash routes cerradas e IDs validados; API relativa via proxy loopback. SessionStore encapsula token con suscripción y almacenamiento tolerante a fallo. ApiClient valida schemas y solo invalida token correspondiente al401. ChatSync aborta/desestima resultados tras detener y conserva cursor servidor, nunca reloj local. Formularios con estado pendiente y validación compartida; confirmaciones dialog nativo.
React muestra contenido usuario escapado. No librerías de iconos/router/store, sin scripts externos ni imágenes remotas. DOM tests no reemplazan navegador.
## Complexity Tracking
Sin violaciones. Dependencias DOM solo desarrollo para verificar flujos; no introducir base adicional ni contadores/servicios en servidor.
