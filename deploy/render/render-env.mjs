import { fileURLToPath } from 'node:url';

export function renderEnvironment(input) {
  if (input.RENDER !== 'true' || input.NODE_ENV !== 'production') throw new Error('Este arranque exige Render y modo production.');
  const platform = new URL(input.RENDER_EXTERNAL_URL);
  if (platform.protocol !== 'https:' || !platform.hostname.endsWith('.onrender.com') || platform.origin !== input.RENDER_EXTERNAL_URL) throw new Error('URL asignada por Render inválida.');
  return {
    ...input,
    PUBLIC_ORIGIN: input.PUBLIC_ORIGIN || platform.origin,
    HOST: '0.0.0.0', PORT: input.PORT || '10000', TRUST_PROXY: 'render',
    UPLOAD_ROOT: '/var/data/marketnear/uploads',
    WEB_ROOT: fileURLToPath(new URL('../../apps/web/dist', import.meta.url)),
  };
}
