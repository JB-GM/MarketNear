import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const script = fileURLToPath(new URL('../render-caddy.mjs', import.meta.url));
test('Caddy solo admite un dominio y no permite inyectar directivas', () => {
  const valid = spawnSync(process.execPath, [script, 'marketnear.example'], { encoding: 'utf8', windowsHide: true });
  assert.equal(valid.status, 0); assert.ok(valid.stdout.startsWith('marketnear.example {'));
  assert.ok(valid.stdout.includes('header_up X-Forwarded-For {remote_host}'));
  for (const domain of ['https://marketnear.example', 'marketnear.example\n:80', '*', 'localhost', 'user@marketnear.example', 'marketnear.example/path']) {
    assert.equal(spawnSync(process.execPath, [script, domain], { encoding: 'utf8', windowsHide: true }).status, 1);
  }
});
