const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  // React Native y las pantallas deben usar la misma instancia de React.
  // npm puede colocar el React de Vite en el node_modules raíz.
  const target = name === 'react' || name.startsWith('react/')
    ? require.resolve(name, { paths: [__dirname] })
    : name;
  return (upstream ?? context.resolveRequest)(context, target, platform);
};

module.exports = config;
