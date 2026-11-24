# Research
## Framework y local
Decision: React19.3.1, Vite8.3.4, plugin-react6.1.2; Node24 compatible (Vite exige20.19+/22.12+). Registro npm verificado. TS6 existente. Proxy /api y /uploads hacia loopback3000; strictPort5173. Sin router/query/UI extra.
Rationale: SPA acotada, mínimo mantenimiento y misma API; hosting no solicitado.
Alternatives: router/store/query externos añaden coste innecesario; publicación nube viola alcance local.
## Sesión
Decision: sessionStorage únicamente clave MarketNear y token, memoria si acceso storage falla; /me al arrancar.401 autenticado invalida solo si token sigue vigente;403 no sale. Limpiar toda UI al salir/cambiar sesión.
Rationale: por pestaña y recarga sin persistencia duradera. JS puede leerlo, no protección XSS; no OTP almacenado, sin tokens en URL/log.
Alternatives: localStorage persiste más; cookies HttpOnly requieren cambiar auth/CSRF fuera de fase.
## Polling
Decision: timeout tras completar, AbortController+stopped guard; after/epoch exactos servidor, reset vacía, merge porID, orden createdAt/id. Drenar hasMore secuencial; envío no adelanta cursor. Error429 respeta Retry-After; otros esperan4s; parar en navegación/sesión.
Rationale: evita pérdidas y respuestas obsoletas, soporta cleanup StrictMode. No setInterval superpuesto.
## UI y verificación
Decision: español, papel/verde bosque, sidebar desktop/bottom nav móvil; etiquetas visibles, foco y dialog nativo. Sin catálogo ficticio en datos reales; QA aislada con fotos sintéticas identificadas.
Rationale: acciones principales claras; React escapa texto. jsdom/testing-library para comportamientos, CUA para navegador real; reportar límites de viewport si no soportado.
## Fuentes primarias
Investigación delegada por skill plan completada antes de implementación.
- https://v8.vite.dev/blog/announcing-vite8
- https://vite.dev/config/server-options.html#server-proxy
- https://react.dev/versions
- https://react.dev/reference/react/useEffect
- https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage
- https://developer.mozilla.org/en-US/docs/Web/API/AbortController
- https://www.w3.org/WAI/tutorials/forms/labels/
No aclaraciones pendientes.
