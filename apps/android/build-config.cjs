function androidConfig(env) {
  const internal = env.MARKETNEAR_ANDROID_TEST === '1';
  const raw = env.EXPO_PUBLIC_API_URL || (internal ? 'http://127.0.0.1:3000' : 'https://marketnear.onrender.com');
  let url;
  try { url = new URL(raw); } catch { throw new Error('Define EXPO_PUBLIC_API_URL.'); }
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('EXPO_PUBLIC_API_URL debe contener solo el origen, sin credenciales ni rutas.');
  }
  const privateHost = /^(127\.0\.0\.1|10(?:\.\d{1,3}){3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(url.hostname);
  if (!(url.protocol === 'https:' || (internal && url.protocol === 'http:' && privateHost))) {
    throw new Error('Producción exige HTTPS; HTTP solo para pruebas por USB o una IP privada.');
  }
  return {
    name: internal ? 'MarketNear Pruebas' : 'MarketNear',
    slug: 'marketnear',
    version: '0.3.1',
    icon: './assets/brand-v1/app-icon.png',
    platforms: ['android'],
    orientation: 'portrait',
    android: {
      package: internal ? 'com.marketnear.android.test' : 'com.marketnear.android',
      versionCode: 7, allowBackup: false, softwareKeyboardLayoutMode: 'resize',
      adaptiveIcon: { foregroundImage: './assets/brand-v1/adaptive-foreground.png', backgroundColor: '#f2f7fd' },
    },
    extra: { apiOrigin: url.origin, internalTest: internal },
    plugins: [
      ['expo-build-properties', { android: { usesCleartextTraffic: internal } }],
      'expo-secure-store',
      ['expo-image-picker', { microphonePermission: false, cameraPermission: false }],
    ],
  };
}

module.exports = { androidConfig };
