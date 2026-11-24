# Plan 009

En Android, las fotos seleccionadas se adjuntan como `File` de Expo al campo multipart `images`. Se comprueba el archivo local antes de enviarlo y se conserva el identificador de la publicación para repetir la subida si falla.

- Expo/React Native, TypeScript y componentes nativos con navegación mínima. Reusar esquemas y contratos de `@marketnear/shared`; no acceder a MongoDB desde el teléfono.
- Mantener web y backend. Cliente Android separado porque almacenamiento, subida y ciclo de vida difieren del navegador. Sin dependencias de navegación adicionales para este primer flujo.
- Compilar localmente con Android SDK, JDK compatible y Gradle. Usar variante interna para pruebas, con ID separado. Hostinger seguirá como destino del backend, no como sistema de distribución del APK.
- USB: `adb reverse tcp:3000 tcp:3000`; la API permanece en loopback. Wi-Fi solo con un origen privado elegido explícitamente y un entorno de pruebas aislado. Producción: HTTPS.
- Usar [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) y [Expo ImagePicker](https://docs.expo.dev/versions/latest/sdk/imagepicker/). Verificar el bundle y los flujos, no inferir funcionamiento en dispositivo a partir de pruebas Node.
