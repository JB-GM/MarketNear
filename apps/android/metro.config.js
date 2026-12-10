const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// El paquete del monorepo se resuelve por su ruta relativa y no por el enlace de npm,
// que apunta a una ruta absoluta: así también compila desde una unidad corta (subst).
const shared = path.resolve(__dirname, '../../packages/shared');
config.watchFolders = [...new Set([...(config.watchFolders ?? []), shared])];
config.resolver.extraNodeModules = { ...(config.resolver.extraNodeModules ?? {}), '@marketnear/shared': shared };
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  // React Native y las pantallas deben usar la misma instancia de React.
  // npm puede colocar el React de Vite en el node_modules raíz.
  const target = name === 'react' || name.startsWith('react/')
    ? require.resolve(name, { paths: [__dirname] })
    : name === '@marketnear/shared' ? path.join(shared, 'dist', 'index.js') : name;
  return (upstream ?? context.resolveRequest)(context, target, platform);
};

module.exports = config;
