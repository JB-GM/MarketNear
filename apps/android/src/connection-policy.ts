export function testServerOrigin(input: string): string {
  const url = new URL(input.trim());
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('Usa solo la dirección del servidor, sin rutas ni credenciales.');
  const privateHost = /^(127\.0\.0\.1|localhost|10(?:\.\d{1,3}){3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && privateHost)) throw new Error('Usa HTTPS. HTTP solo está permitido para una red privada de pruebas.');
  return url.origin;
}
