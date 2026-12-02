import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../verify-release.mjs', import.meta.url));
test('paquete transferido rechaza cambios, faltantes, extras, secretos y rutas externas', async () => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'marketnear-release-'));
  const body = 'contenido de prueba';
  const hash = createHash('sha256').update(body).digest('hex');
  const manifest = files => fs.writeFile(path.join(root, 'release-manifest.json'), JSON.stringify({ files }));
  const verify = () => spawnSync(process.execPath, [script, '--dir', root], { encoding: 'utf8', windowsHide: true }).status;
  try {
    await fs.writeFile(path.join(root, 'app.txt'), body);
    await manifest({ 'app.txt': hash });
    assert.equal(verify(), 0);
    await fs.writeFile(path.join(root, 'app.txt'), 'alterado');
    assert.equal(verify(), 1);
    await fs.unlink(path.join(root, 'app.txt'));
    assert.equal(verify(), 1);
    await fs.writeFile(path.join(root, 'app.txt'), body);
    await fs.writeFile(path.join(root, 'extra.txt'), body);
    assert.equal(verify(), 1);
    await fs.unlink(path.join(root, 'extra.txt'));
    await fs.writeFile(path.join(root, '.env'), body);
    await manifest({ 'app.txt': hash, '.env': hash });
    assert.equal(verify(), 1);
    await fs.unlink(path.join(root, '.env'));
    for (const name of ['../outside.txt', 'C:/outside.txt', 'dir\\outside.txt', '/outside.txt']) {
      await manifest({ [name]: hash });
      assert.equal(verify(), 1);
    }
    await manifest({ 'app.txt': hash });
    assert.equal(verify(), 0);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
