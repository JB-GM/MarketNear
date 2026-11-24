import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
const target = new URL('../apps/api/.env', import.meta.url);
const env = [
  'NODE_ENV=development', 'HOST=127.0.0.1', 'PORT=3000',
  'MONGODB_URI=mongodb://127.0.0.1:27017/marketnear',
  'CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173',
  'OTP_SECRET=' + randomBytes(32).toString('hex'),
  'JWT_SECRET=' + randomBytes(32).toString('hex'), '',
].join('\n');
try {
  await writeFile(target, env, { flag: 'wx', mode: 0o600 });
  console.log('Configuración local creada; secretos no mostrados.');
} catch (error) {
  if (error.code === 'EEXIST') console.log('.env ya existe; se conservó sin cambios.');
  else throw error;
}

