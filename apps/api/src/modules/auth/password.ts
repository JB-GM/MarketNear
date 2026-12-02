import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  return 'scrypt$32768$8$3$' + salt + '$' + (await derive(password, salt)).toString('hex');
}
// Igualar el trabajo criptográfico para correos ausentes y cuentas sin contraseña.
const dummyHash = 'scrypt$32768$8$3$' + '0'.repeat(32) + '$' + '0'.repeat(128);
export async function verifyPassword(password: string, hash: string | null | undefined): Promise<boolean> {
  const value = hash ?? dummyHash;
  if (!/^scrypt\$32768\$8\$3\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(value)) return false;
  const parts = value.split('$');
  const actual = await derive(password, parts[4]!);
  return timingSafeEqual(actual, Buffer.from(parts[5]!, 'hex')) && !!hash;
}
