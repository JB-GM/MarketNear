# MarketNear Android — prueba interna por USB

No publiques este APK como versión de producción. Está destinado a pruebas y usa un ID distinto. No necesita Metro, pero sí la API. No necesita exponer MongoDB ni la API a Internet.

1. Arranca la API local desde MarketNear con `npm.cmd run dev` y mantén MongoDB activo. Si es una base nueva, prepara el catálogo como se indica en la fase 007.
2. Conecta un Android con depuración USB activada, acepta la autorización del equipo y comprueba `adb devices`.
3. Ejecuta `adb reverse tcp:3000 tcp:3000` y después `adb install -r MarketNear-Android-pruebas.apk`. Si ADB no está en PATH, ejecuta el `adb.exe` de Android SDK/platform-tools. Si hay varios dispositivos, añade `-s SERIAL`.
4. Abre MarketNear Pruebas. Pide el código, completa perfil, explora, crea y edita un anuncio con foto. Para chat usa dos cuentas distintas (por ejemplo, Android y web). En el modo local existente el código sale en la consola de la API cuando no se configuró correo.
5. Comprueba recepción, pausa al poner Android en segundo plano, reanudación, errores con red desconectada y persistencia tras cerrar/abrir. Verifica que una foto rechazada no crea un anuncio duplicado.

## Compilación local desde el código

Requiere Node, Android SDK con Platform 36 y JDK compatible con Gradle. En Windows prepara una copia de compilación en una ruta corta (por ejemplo `C:\mn`), sin copiar `node_modules` ni archivos `.env`. Ninja puede rechazar rutas de objetos de más de 260 caracteres. Los pasos usan PowerShell desde esa copia.

```powershell
npm.cmd ci
npm.cmd run build --workspace=@marketnear/shared
npm.cmd run typecheck --workspace=@marketnear/android
npm.cmd run test --workspace=@marketnear/android
$env:MARKETNEAR_ANDROID_TEST = '1'
Set-Location apps/android
npx.cmd expo prebuild --platform android --template expo-template-bare-minimum@sdk-56 --no-install
Set-Location android
.\gradlew.bat :app:assembleRelease '-PreactNativeArchitectures=arm64-v8a'
```

El APK queda en `app/build/outputs/apk/release/`. El proyecto nativo es generado; al cambiar de variante, regénéralo en una copia de compilación limpia. No reutilices la firma de prueba para distribución pública. Para HTTPS, configura `EXPO_PUBLIC_API_URL` como el origen de la API; la versión de producción no permite HTTP. Para Wi-Fi local se necesita un entorno de pruebas separado y la IP privada correspondiente; no se cambia el bind de la API en esta fase.
