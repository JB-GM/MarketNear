import { readFileSync } from 'node:fs';
const domain = process.argv[2] ?? '';
if (domain.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
  console.error('Indica un dominio DNS en minúsculas, sin protocolo, puerto ni ruta.'); process.exit(1);
}
process.stdout.write(readFileSync(new URL('./Caddyfile.template', import.meta.url), 'utf8').replaceAll('__DOMAIN__', domain));
