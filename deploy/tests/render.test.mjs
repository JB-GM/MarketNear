import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderEnvironment } from '../render/render-env.mjs';
test('Render usa su origen HTTPS, puerto asignado y rutas absolutas sin interpolar secretos', () => {
  const input = { NODE_ENV: 'production', RENDER: 'true', RENDER_EXTERNAL_URL: 'https://example-marketnear.onrender.com', PORT: '12345' };
  const result = renderEnvironment(input);
  assert.equal(result.PUBLIC_ORIGIN, input.RENDER_EXTERNAL_URL);
  assert.equal(result.PORT, '12345'); assert.equal(result.HOST, '0.0.0.0');
  assert.equal(result.UPLOAD_ROOT, '/var/data/marketnear/uploads');
  assert.match(result.WEB_ROOT, /apps[\\/]web[\\/]dist$/);
  assert.equal(renderEnvironment({ ...input, PUBLIC_ORIGIN: 'https://custom.example' }).PUBLIC_ORIGIN, 'https://custom.example');
  for (const override of [{ RENDER: 'false' }, { NODE_ENV: 'development' }, { RENDER_EXTERNAL_URL: 'http://example.onrender.com' }, { RENDER_EXTERNAL_URL: 'https://example.onrender.com/path' }, { RENDER_EXTERNAL_URL: 'https://evil.example' }]) assert.throws(() => renderEnvironment({ ...input, ...override }));
});
