# MarketNear 0.3.0 — Pruebas en otros teléfonos

Instalador: `MarketNear-Android-pruebas-v0.3.0.apk`. Android 7 o posterior, procesador ARM de 32 o 64 bits. No requiere Google Play. Esta entrega es de pruebas y usa el paquete separado MarketNear Pruebas.

1. Copia el APK al teléfono y ábrelo. Si Android lo solicita, permite a la aplicación de archivos o navegador instalar este APK. Si ya tienes MarketNear Pruebas firmado con la misma clave, se actualiza conservando los datos. No desinstales la versión anterior si necesitas conservar su información local.
2. Abre MarketNear Pruebas. En el acceso, pulsa **Ajustes y ayuda**; con sesión iniciada, entra a **Perfil → Ajustes, planes y ayuda**.
3. En Ajustes abre **Servidor de pruebas** y escribe la URL HTTPS de la API en Render, por ejemplo `https://NOMBRE-REAL.onrender.com`. No agregues `/api`. Guarda y continúa. Usa únicamente el servidor indicado por el responsable de las pruebas. Cambiar de servidor cierra la sesión local.
4. Conecta el teléfono a Internet y prueba registro/código, acceso, recuperación, publicación con fotos y chat con otra cuenta.

La API aún necesita publicarse en Render para probar en teléfonos fuera del túnel USB local. El valor inicial `http://127.0.0.1:3000` solo sirve en el teléfono conectado con `adb reverse tcp:3000 tcp:3000`; no apunta a la computadora desde otros teléfonos. El APK puede instalarse sin la API, pero las funciones de cuentas/datos requieren un servidor accesible.

Temas: **Ajustes → Apariencia → Claro / Oscuro / Automático**. La elección se conserva en ese dispositivo. Los planes Impulso y Negocio son información de próximas funciones; no hay cobros ni promociones activas. El contacto de soporte todavía está pendiente de definir.

Para validar esta entrega: probar ambos temas, cerrar/abrir la app, volver con el botón de Android desde ajustes, probar galería y teclado, y utilizar dos teléfonos para conversar. No se han verificado todos esos recorridos físicamente en varios modelos.
