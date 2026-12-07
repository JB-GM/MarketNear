# APK privado conectado a producción

La web publicada es https://marketnear.onrender.com. El APK usa esa misma API y los mismos datos; no necesita la computadora, Metro ni `adb reverse` para funcionar. No se publica en Google Play ni en una página pública de descarga.

Configuración de la entrega: MarketNear 0.3.1, paquete `com.marketnear.android`, versionCode 7, Android API 24 o superior, ARM de 32/64 bits. HTTPS obligatorio; no contiene selector de servidor de pruebas. La variante anterior `com.marketnear.android.test` puede permanecer instalada, pero apunta a otro espacio local de sesión. Conviene distinguir los iconos por nombre: «MarketNear» y «MarketNear Pruebas».

Para compilar en Windows, usar JDK 17 (`MARKETNEAR_JAVA_HOME` si está en otra ubicación), SDK Android y una copia en una ruta muy corta, como `C:\mn`. Las rutas largas pueden romper CMake/Ninja. Ejecutar `npx expo prebuild --platform android --no-install` desde `apps/android`, con `EXPO_PUBLIC_API_URL=https://marketnear.onrender.com` y `MARKETNEAR_ANDROID_TEST=0`; después ejecutar `powershell -NoProfile -File scripts/build-android-release.ps1` desde la raíz.

La firma dedicada se conserva en `C:\Users\topix\.marketnear\android\marketnear-release.jks`, con contraseña protegida mediante DPAPI para este usuario de Windows. Conservar una copia recuperable de la firma y su contraseña antes de cambiar de computadora; perder la clave impide actualizar instalaciones existentes con la misma firma. No incluir claves, contraseñas ni `.env` en Git o en el APK.

Entregar `outputs/MarketNear-Android-0.3.1.apk` por un canal privado y comprobar su SHA256. Con USB autorizado, `adb -s SERIAL install -r RUTA_APK` instala o actualiza sin borrar la sesión. En cada uno de los tres teléfonos: abrir, iniciar sesión, cargar el catálogo, consultar una publicación/foto, enviar y recibir un chat y probar galería. Repetir sin túnel USB y cerrar/abrir la aplicación. La autorización para instalar aplicaciones externas puede requerir intervención del dueño del teléfono.

Soporte y remitente de códigos: correogenenal@gmail.com. Registro y recuperación conservan los mismos contratos que la web.
